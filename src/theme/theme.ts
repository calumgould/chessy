import { DarkTheme, DefaultTheme } from '@react-navigation/native'
import { adaptNavigationTheme, MD3DarkTheme, MD3LightTheme } from 'react-native-paper'

export const spacing = { small: 8, medium: 16, large: 24, extraLarge: 40 } as const
export const layout = { contentWidth: 640, cornerRadius: 24 } as const

export const paperLightTheme = {
  ...MD3LightTheme,
  colors: {
    ...MD3LightTheme.colors,
    primary: '#315E45',
    onPrimary: '#FFFFFF',
    primaryContainer: '#D4E8D8',
    onPrimaryContainer: '#102D1D',
    secondary: '#526354',
    onSecondary: '#FFFFFF',
    secondaryContainer: '#D5E8D6',
    onSecondaryContainer: '#102114',
    background: '#F7F8F2',
    onBackground: '#1A211C',
    surface: '#F7F8F2',
    onSurface: '#1A211C',
    surfaceVariant: '#DFE5DA',
    onSurfaceVariant: '#424A41',
    outline: '#727C70',
    outlineVariant: '#C2CBBE',
    elevation: {
      level0: 'transparent',
      level1: '#EFF2EA',
      level2: '#E9EEE4',
      level3: '#E3EADF',
      level4: '#E1E8DC',
      level5: '#DBE4D6',
    },
  },
}

export const paperDarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#A3D1AE',
    onPrimary: '#103721',
    primaryContainer: '#274E35',
    onPrimaryContainer: '#D4E8D8',
    secondary: '#B9CCB9',
    onSecondary: '#253427',
    secondaryContainer: '#3B4B3D',
    onSecondaryContainer: '#D5E8D6',
    background: '#111712',
    onBackground: '#DFE5DA',
    surface: '#111712',
    onSurface: '#DFE5DA',
    surfaceVariant: '#424A41',
    onSurfaceVariant: '#C2CBBE',
    outline: '#8C9689',
    outlineVariant: '#424A41',
    elevation: {
      level0: 'transparent',
      level1: '#19201A',
      level2: '#1D261F',
      level3: '#222C24',
      level4: '#242E26',
      level5: '#28332A',
    },
  },
}

export const { LightTheme: navigationLightTheme, DarkTheme: navigationDarkTheme } =
  adaptNavigationTheme({
    reactNavigationLight: DefaultTheme,
    reactNavigationDark: DarkTheme,
    materialLight: paperLightTheme,
    materialDark: paperDarkTheme,
  })
