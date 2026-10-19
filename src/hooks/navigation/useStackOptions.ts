import type { NativeStackNavigationOptions } from '@react-navigation/native-stack'

import useAppTheme from '@/hooks/theme/useAppTheme'

const useStackOptions = (): NativeStackNavigationOptions => {
  const { colors, fonts } = useAppTheme()

  return {
    headerStyle: { backgroundColor: colors.background },
    headerTitleStyle: fonts.titleLarge,
    headerShadowVisible: false,
    headerTintColor: colors.onSurface,
    headerBackButtonDisplayMode: 'minimal',
    contentStyle: { backgroundColor: colors.background },
  }
}

export default useStackOptions
