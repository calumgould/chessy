#import "StockfishBridge.h"
#import <CommonCrypto/CommonDigest.h>

#include <algorithm>
#include <array>
#include <cstdio>
#include <memory>
#include <mutex>
#include <sstream>
#include <stdexcept>
#include "attacks.h"
#include "engine.h"
#include "movegen.h"
#include "uci.h"

@implementation CSFAnalysisLine
@end

@implementation CSFAnalysisResult
@end

@interface CSFAnalysisBatch : NSObject
@property(nonatomic, strong) NSMutableArray<CSFAnalysisLine *> *pending;
@property(nonatomic, strong) CSFAnalysisLine *latestTop;
@end

@implementation CSFAnalysisBatch
@end

static NSString * const NetworkHash = @"1a298aa575a085434d29027978dc36867fe9c5bcea9376654b7a8eba1e52dfc2";

static NSError *BridgeError(NSString *message) {
  return [NSError errorWithDomain:@"ChessyStockfish" code:1
                        userInfo:@{NSLocalizedDescriptionKey: message}];
}

static NSString *CopyString(std::string_view value) {
  return [[NSString alloc] initWithBytes:value.data() length:value.size()
                               encoding:NSUTF8StringEncoding] ?: @"";
}

static void SetScore(CSFAnalysisLine *result, const Stockfish::Score& score) {
  if (score.is<Stockfish::Score::Mate>()) {
    int plies = score.get<Stockfish::Score::Mate>().plies;

    result.scoreUnit = @"mate";
    result.scoreValue = (plies > 0 ? plies + 1 : plies) / 2;
  } else if (score.is<Stockfish::Score::Tablebase>()) {
    auto tablebase = score.get<Stockfish::Score::Tablebase>();

    result.scoreUnit = @"cp";
    result.scoreValue = (tablebase.win ? 20000 : -20000) - tablebase.plies;
  } else {
    result.scoreUnit = @"cp";
    result.scoreValue = score.get<Stockfish::Score::InternalUnits>().value;
  }
}

@implementation StockfishBridge {
  dispatch_queue_t _control;
  NSLock *_identityLock;
  NSString *_latestId;
  uint64_t _generation;
  uint64_t _activeGeneration;
  NSString *_networkPath;
  std::unique_ptr<Stockfish::Engine> _engine;
  CSFCompletion _activeCompletion;
}

- (instancetype)initWithNetworkPath:(NSString *)networkPath {
  self = [super init];

  if (self) {
    _control = dispatch_queue_create("app.chessy.stockfish.control",
                                     DISPATCH_QUEUE_SERIAL_WITH_AUTORELEASE_POOL);
    _identityLock = [NSLock new];
    _networkPath = [networkPath copy];
  }

  return self;
}

- (BOOL)isCurrent:(uint64_t)generation {
  [_identityLock lock];

  BOOL current = _generation == generation;

  [_identityLock unlock];
  return current;
}

- (void)validateNetwork {
  NSDictionary *attributes = [[NSFileManager defaultManager] attributesOfItemAtPath:_networkPath error:nil];

  if ([attributes fileSize] != 98511183) {
    throw std::runtime_error("Bundled Stockfish network is missing or has the wrong size.");
  }

  FILE *file = fopen(_networkPath.fileSystemRepresentation, "rb");

  if (!file) {
    throw std::runtime_error("Bundled Stockfish network cannot be opened.");
  }

  CC_SHA256_CTX context;

  CC_SHA256_Init(&context);

  std::array<unsigned char, 65536> buffer;

  size_t count;

  while ((count = fread(buffer.data(), 1, buffer.size(), file)) > 0) {
    CC_SHA256_Update(&context, buffer.data(), (CC_LONG)count);
  }

  BOOL failed = ferror(file);

  fclose(file);

  unsigned char digest[CC_SHA256_DIGEST_LENGTH];

  CC_SHA256_Final(digest, &context);

  NSMutableString *hash = [NSMutableString string];

  for (unsigned char byte : digest) {
    [hash appendFormat:@"%02x", byte];
  }

  if (failed || ![hash isEqualToString:NetworkHash]) {
    throw std::runtime_error("Bundled Stockfish network failed SHA-256 verification.");
  }
}

- (void)ensureEngine {
  if (_engine) {
    return;
  }

  [self validateNetwork];

  static std::once_flag initialized;

  std::call_once(initialized, [] {
    Stockfish::Attacks::init();
    Stockfish::Position::init();
  });

  auto engine = std::make_unique<Stockfish::Engine>(std::filesystem::path(_networkPath.UTF8String));

  engine->set_on_verify_network([](std::string_view message) {
    // Report a bad engine file before Stockfish can close the app.
    if (message.substr(0, 6) == "ERROR:") {
      throw std::runtime_error(std::string(message));
    }
  });
  engine->set_on_start([] {});
  engine->set_on_iter([](const Stockfish::Engine::InfoIter&) {});
  engine->set_tt_size(64);
  engine->verify_network();
  _engine = std::move(engine);
}

- (void)prepareWithCompletion:(void (^)(NSDictionary *, NSError *))completion {
  dispatch_async(_control, ^{
    try {
      [self ensureEngine];
      completion(@{@"version": CopyString(Stockfish::engine_info()),
                   @"networkSHA256": NetworkHash, @"networkBytes": @98511183,
                   @"networkPath": self->_networkPath, @"threads": @1, @"hashMiB": @64}, nil);
    } catch (const std::exception& error) {
      completion(nil, BridgeError(CopyString(error.what())));
    }
  });
}

- (void)stopActive {
  if (_engine) {
    _engine->stop();
    _engine->wait_for_search_finished();
  }

  if (_activeCompletion) {
    CSFCompletion completion = _activeCompletion;

    _activeCompletion = nil;
    completion(nil, nil);
  }
}

- (void)analyzeWithRequestId:(NSString *)requestId moves:(NSArray<NSString *> *)moves
                     nodes:(NSInteger)nodes multiPV:(NSInteger)multiPV completion:(CSFCompletion)completion {
  if (requestId.length == 0 || nodes < 1000 || nodes > 1000000 || moves.count > 4096
      || multiPV < 1 || multiPV > Stockfish::MAX_MOVES) {
    completion(nil, BridgeError(@"Invalid analysis request, node budget (1000–1000000), or candidate count (1–256)."));
    return;
  }

  NSArray<NSString *> *history = [moves copy];

  [_identityLock lock];

  uint64_t generation = ++_generation;

  _latestId = [requestId copy];
  dispatch_async(_control, ^{
    if (![self isCurrent:generation]) {
      completion(nil, nil);
      return;
    }

    [self stopActive];

    try {
      [self ensureEngine];

      std::istringstream option("name MultiPV value " + std::to_string(multiPV));

      self->_engine->get_options().setoption(option);

      std::vector<std::string> replay;

      for (NSString *move in history) {
        replay.emplace_back(move.UTF8String);
      }

      auto error = self->_engine->set_position(Stockfish::StartFEN, replay);

      if (error) {
        throw std::runtime_error(error->what());
      }

      if (![self isCurrent:generation]) {
        completion(nil, nil);
        return;
      }

      std::string rootFen = self->_engine->fen();
      Stockfish::Position root;
      Stockfish::StateInfo rootState;

      auto rootError = root.set(rootFen, false, &rootState);

      if (rootError) {
        throw std::runtime_error(rootError->what());
      }

      NSUInteger expectedLines = std::min<Stockfish::usize>(
        multiPV, Stockfish::MoveList<Stockfish::LEGAL>(root).size());
      CSFAnalysisResult *result = [CSFAnalysisResult new];
      CSFAnalysisBatch *batch = [CSFAnalysisBatch new];

      batch.pending = [NSMutableArray array];
      result.requestId = requestId;
      result.rootFen = CopyString(rootFen);
      result.bestMove = @"";
      result.lines = @[];
      self->_activeGeneration = generation;
      self->_activeCompletion = completion;
      self->_engine->set_on_update_full([result, batch, expectedLines](const Stockfish::Engine::InfoFull& info) {
        @autoreleasepool {
          if (info.multiPV == 1) {
            [batch.pending removeAllObjects];
            batch.latestTop = nil;
          }

          if (info.multiPV < 1 || info.multiPV > expectedLines || info.depth < 1) {
            [batch.pending removeAllObjects];
            return;
          }

          CSFAnalysisLine *candidate = [CSFAnalysisLine new];

          candidate.rank = info.multiPV;
          candidate.depth = info.depth;
          candidate.nodes = info.nodes;
          candidate.bound = info.bound.empty() ? @"exact" : CopyString(info.bound);
          SetScore(candidate, info.score);

          std::istringstream line{std::string(info.pv)};
          std::string move;
          NSMutableArray<NSString *> *pv = [NSMutableArray array];

          while (line >> move) {
            [pv addObject:CopyString(move)];
          }

          candidate.pv = pv;

          if (pv.count == 0) {
            [batch.pending removeAllObjects];
            return;
          }

          if (info.multiPV == 1) {
            batch.latestTop = candidate;
          }

          if (info.multiPV != batch.pending.count + 1
              || (batch.pending.count > 0 && candidate.depth != batch.pending.firstObject.depth)) {
            [batch.pending removeAllObjects];
            return;
          }

          BOOL duplicate = NO;

          for (CSFAnalysisLine *previous in batch.pending) {
            if ([previous.pv.firstObject isEqualToString:pv.firstObject]) {
              duplicate = YES;
              break;
            }
          }

          if (duplicate) {
            [batch.pending removeAllObjects];
            return;
          }

          [batch.pending addObject:candidate];

          if (batch.pending.count == expectedLines) {
            result.lines = batch.pending;
          }
        }
      });
      self->_engine->set_on_update_no_moves([result](const Stockfish::Engine::InfoShort&) {
        @autoreleasepool {
          result.lines = @[];
        }
      });

      __weak StockfishBridge *weakSelf = self;

      self->_engine->set_on_bestmove([weakSelf, result, batch, generation](std::string_view best, std::string_view) {
        @autoreleasepool {
          result.bestMove = CopyString(best);

          if (![result.lines.firstObject.pv.firstObject isEqualToString:result.bestMove]) {
            result.lines = [batch.latestTop.pv.firstObject isEqualToString:result.bestMove]
              ? @[batch.latestTop] : @[];
          }

          StockfishBridge *owner = weakSelf;

          if (!owner) {
            return;
          }

          // Wait elsewhere so this worker does not wait for itself to finish.
          dispatch_async(owner->_control, ^{
            if (owner->_activeGeneration != generation || !owner->_activeCompletion) {
              return;
            }

            owner->_engine->wait_for_search_finished();

            CSFCompletion finished = owner->_activeCompletion;

            owner->_activeCompletion = nil;
            finished([owner isCurrent:generation] ? result : nil, nil);
          });
        }
      });

      Stockfish::Search::LimitsType limits;

      limits.nodes = nodes;
      limits.startTime = Stockfish::now();
      self->_engine->go(limits);
    } catch (const std::exception& error) {
      self->_activeCompletion = nil;
      completion(nil, BridgeError(CopyString(error.what())));
    }
  });
  [_identityLock unlock];
}

- (void)cancelWithRequestId:(NSString *)requestId {
  [_identityLock lock];

  if (![_latestId isEqualToString:requestId]) {
    [_identityLock unlock];
    return;
  }

  uint64_t cancelled = _generation;

  ++_generation;
  _latestId = nil;
  dispatch_async(_control, ^{
    if (self->_activeGeneration == cancelled) {
      [self stopActive];
    }
  });
  [_identityLock unlock];
}

- (void)disposeWithCompletion:(void (^)(void))completion {
  [_identityLock lock];
  ++_generation;
  _latestId = nil;
  dispatch_async(_control, ^{
    [self stopActive];
    self->_engine.reset();
    completion();
  });
  [_identityLock unlock];
}
@end
