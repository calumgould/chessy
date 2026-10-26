#import <Foundation/Foundation.h>

NS_ASSUME_NONNULL_BEGIN

@interface CSFAnalysisLine : NSObject
@property(nonatomic) NSInteger rank;
@property(nonatomic, copy) NSArray<NSString *> *pv;
@property(nonatomic, copy) NSString *scoreUnit;
@property(nonatomic) NSInteger scoreValue;
@property(nonatomic, copy) NSString *bound;
@property(nonatomic) NSInteger depth;
@property(nonatomic) NSUInteger nodes;
@end

@interface CSFAnalysisResult : NSObject
@property(nonatomic, copy) NSString *requestId;
@property(nonatomic, copy) NSString *bestMove;
@property(nonatomic, copy) NSArray<CSFAnalysisLine *> *lines;
@property(nonatomic, copy) NSString *rootFen;
@end

typedef void (^CSFCompletion)(CSFAnalysisResult * _Nullable result, NSError * _Nullable error);

@interface StockfishBridge : NSObject
- (instancetype)initWithNetworkPath:(NSString *)networkPath;
- (void)prepareWithCompletion:(void (^)(NSDictionary * _Nullable info, NSError * _Nullable error))completion;
- (void)analyzeWithRequestId:(NSString *)requestId
                     moves:(NSArray<NSString *> *)moves
                     nodes:(NSInteger)nodes
                   multiPV:(NSInteger)multiPV
                completion:(CSFCompletion)completion;
- (void)cancelWithRequestId:(NSString *)requestId;
- (void)disposeWithCompletion:(void (^)(void))completion;
@end

NS_ASSUME_NONNULL_END
