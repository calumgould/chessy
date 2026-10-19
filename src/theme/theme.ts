import { DarkTheme } from '@react-navigation/native'
import { adaptNavigationTheme, MD3DarkTheme } from 'react-native-paper'

export const paperDarkTheme = {
  ...MD3DarkTheme,
  colors: {
    ...MD3DarkTheme.colors,
    primary: '#81B64C',
    onPrimary: '#18230F',
    primaryContainer: '#3C5427',
    onPrimaryContainer: '#E2F2CF',
    secondary: '#CDC9BF',
    onSecondary: '#292722',
    secondaryContainer: '#45423B',
    onSecondaryContainer: '#F1EEE5',
    background: '#24221F',
    onBackground: '#F1EEE5',
    surface: '#302D29',
    onSurface: '#F1EEE5',
    surfaceVariant: '#45423B',
    onSurfaceVariant: '#CDC9BF',
    outline: '#A29D92',
    outlineVariant: '#57524A',
    surfaceInset: '#191815',
    primaryEdge: '#4D722B',
    evaluation: '#FFFFFF',
    onEvaluation: '#24221F',
    error: '#FFB4AB',
    onError: '#690005',
    errorContainer: '#93000A',
    onErrorContainer: '#FFDAD6',
    boardLight: '#EBECD0',
    onBoardLight: '#34392B',
    boardDark: '#779556',
    onBoardDark: '#17230E',
    boardHighlight: '#FFFF0099',
    boardLegalMove: '#0000004D',
    onBoardHighlight: '#263318',
    boardArrow: '#F4BE48',
    reviewBrilliant: '#71D7CE',
    reviewGreat: '#8DB9EB',
    reviewBook: '#C4AE8B',
    reviewMistake: '#ED9443',
    reviewBlunder: '#E65B55',
    onBoardArrow: '#332709',
    elevation: {
      level0: 'transparent',
      level1: '#37342F',
      level2: '#3E3A34',
      level3: '#454039',
      level4: '#4B453D',
      level5: '#514A41',
    },
  },
}

const { DarkTheme: adaptedDarkTheme } = adaptNavigationTheme({
  reactNavigationDark: DarkTheme,
  materialDark: paperDarkTheme,
})

export const navigationDarkTheme = { ...DarkTheme, ...adaptedDarkTheme }
