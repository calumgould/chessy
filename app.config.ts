import type { ExpoConfig } from 'expo/config'

const config: ExpoConfig = {
  name: 'Chessy',
  slug: 'chessy',
  version: '0.1.0',
  platforms: ['ios'],
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  plugins: [
    'expo-dev-client',
    'expo-sqlite',
    'expo-font',
    [
      'expo-splash-screen',
      {
        backgroundColor: '#24221F',
        image: './assets/splash.png',
        imageWidth: 240,
        resizeMode: 'contain',
      },
    ],
    ['expo-build-properties', { ios: { enableSceneSupport: true } }],
  ],
  ios: {
    supportsTablet: true,
    bundleIdentifier: 'com.calumgould.chessy',
    appleTeamId: 'F3URQP79K7',
  },
}

export default config
