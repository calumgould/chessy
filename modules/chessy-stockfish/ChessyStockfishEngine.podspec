require 'json'

engine = JSON.parse(File.read(File.join(__dir__, 'engine.json')))

Pod::Spec.new do |s|
  s.name = 'ChessyStockfishEngine'
  s.version = engine.fetch('version')
  s.summary = "Private pinned #{engine.fetch('displayName')} engine build"
  s.homepage = engine.fetch('homepage')
  s.author = 'The Stockfish developers'
  s.license = { :type => 'GPL-3.0-or-later', :file => 'vendor/stockfish/Copying.txt' }
  s.platforms = { :ios => '16.4' }
  s.source = { :git => engine.fetch('repositoryUrl'), :commit => engine.fetch('commit') }
  s.static_framework = true
  sources = %w[
    attacks.cpp benchmark.cpp bitboard.cpp evaluate.cpp misc.cpp movegen.cpp movepick.cpp
    position.cpp search.cpp thread.cpp timeman.cpp tt.cpp uci.cpp ucioption.cpp tune.cpp
    syzygy/tbprobe.cpp nnue/nnue_accumulator.cpp nnue/nnue_misc.cpp nnue/network.cpp
    nnue/features/half_ka_v2_hm.cpp nnue/features/full_threats.cpp nnue/features/pp_3wide.cpp
    engine.cpp score.cpp memory.cpp
  ]
  s.source_files = sources.map { |file| "vendor/stockfish/src/#{file}" } + ['vendor/stockfish/src/**/*.h', 'ios/StockfishBridge.mm']
  s.frameworks = 'Foundation'
  # Keep C++17 even when React Native changes the build settings.
  s.compiler_flags = '-std=c++17'
  s.private_header_files = 'vendor/stockfish/src/**/*.h'
  s.pod_target_xcconfig = {
    'CLANG_CXX_LANGUAGE_STANDARD' => 'c++17',
    'CLANG_CXX_LIBRARY' => 'libc++',
    'GCC_ENABLE_CPP_EXCEPTIONS' => 'YES',
    'GCC_OPTIMIZATION_LEVEL' => '3',
    'HEADER_SEARCH_PATHS' => '$(inherited) "${PODS_TARGET_SRCROOT}/vendor/stockfish/src"',
    'GCC_PREPROCESSOR_DEFINITIONS' => '$(inherited) NNUE_EMBEDDING_OFF STOCKFISH_NO_SYSTEM_WIDE_SHM',
    'GCC_PREPROCESSOR_DEFINITIONS[arch=arm64]' => '$(inherited) NNUE_EMBEDDING_OFF STOCKFISH_NO_SYSTEM_WIDE_SHM IS_64BIT USE_POPCNT USE_NEON=8',
  }
end
