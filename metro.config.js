const { getDefaultConfig } = require('expo/metro-config')

const config = getDefaultConfig(__dirname)

config.resolver.assetExts = config.resolver.assetExts.filter((extension) => extension !== 'svg')
config.resolver.sourceExts.push('sql', 'svg')

module.exports = config
