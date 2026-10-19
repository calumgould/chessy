require 'json'

engine = JSON.parse(File.read(File.join(__dir__, '..', 'engine.json')))

Pod::Spec.new do |s|
  s.name = 'ChessyStockfish'
  s.version = '1.0.0'
  s.summary = "Local Expo boundary for official #{engine.fetch('displayName')}"
  s.description = 'Bounded, offline, full-history analysis for Chessy.'
  s.author = 'Chessy contributors'
  s.homepage = engine.fetch('homepage')
  s.license = { :type => 'GPL-3.0-or-later', :file => '../vendor/stockfish/Copying.txt' }
  s.platforms = { :ios => '16.4' }
  s.source = { :git => engine.fetch('repositoryUrl'), :commit => engine.fetch('commit') }
  s.static_framework = true
  s.dependency 'ExpoModulesCore'
  s.dependency 'ChessyStockfishEngine', engine.fetch('version')
  s.source_files = '*.{h,swift}'
  s.public_header_files = 'StockfishBridge.h'
  s.resource_bundles = { 'ChessyStockfishResources' => ['Resources/*.nnue'] }
  s.pod_target_xcconfig = {
    'DEFINES_MODULE' => 'YES',
    'CLANG_CXX_LANGUAGE_STANDARD' => 'c++17',
    'CLANG_CXX_LIBRARY' => 'libc++',
    'GCC_ENABLE_CPP_EXCEPTIONS' => 'YES',
  }
end
