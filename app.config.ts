import type { ExpoConfig } from 'expo/config'

const config: ExpoConfig = {
  name: 'Chessy',
  slug: 'chessy',
  version: '0.1.0',
  platforms: ['ios', 'android'],
  icon: './assets/icon.png',
  userInterfaceStyle: 'automatic',
  plugins: ['expo-dev-client', ['expo-build-properties', { ios: { enableSceneSupport: true } }]],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.chessy.app',
  },
  android: {
    package: 'com.chessy.app',
  },
}

export default config
