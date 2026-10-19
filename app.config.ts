import type { ExpoConfig } from 'expo/config'

import { version } from './package.json'
import app from './src/constants/app.json'

const config: ExpoConfig = {
  name: app.name,
  slug: 'chessy',
  scheme: 'chessy',
  version,
  platforms: ['ios'],
  icon: './assets/icon.png',
  userInterfaceStyle: 'dark',
  orientation: 'portrait',
  plugins: [
    'expo-dev-client',
    'expo-sqlite',
    'expo-font',
    [
      'expo-share-intent',
      {
        disableAndroid: true,
        iosShareExtensionName: `${app.name} Share`,
        iosAppGroupIdentifier: app.appGroupIdentifier,
        iosActivationRules: {
          NSExtensionActivationSupportsText: true,
          NSExtensionActivationSupportsWebURLWithMaxCount: 1,
          NSExtensionActivationSupportsFileWithMaxCount: 1,
        },
      },
    ],
    [
      'expo-audio',
      {
        microphonePermission: false,
        recordAudioAndroid: false,
        enableBackgroundRecording: false,
        enableBackgroundPlayback: false,
      },
    ],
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
    requireFullScreen: true,
    infoPlist: {
      'UISupportedInterfaceOrientations~ipad': [
        'UIInterfaceOrientationPortrait',
        'UIInterfaceOrientationPortraitUpsideDown',
      ],
    },
    bundleIdentifier: app.bundleIdentifier,
    appleTeamId: 'F3URQP79K7',
  },
}

export default config
