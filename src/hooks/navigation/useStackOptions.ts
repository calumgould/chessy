import type { NativeStackNavigationOptions } from '@react-navigation/native-stack'

import { useAppTheme } from '@/hooks/theme/useAppTheme'

export const useStackOptions = (): NativeStackNavigationOptions => {
  const { colors } = useAppTheme()

  return {
    headerStyle: { backgroundColor: colors.background },
    headerTitleStyle: { fontSize: 22, fontWeight: '800' },
    headerShadowVisible: false,
    headerTintColor: colors.onSurface,
    headerBackButtonDisplayMode: 'minimal',
    contentStyle: { backgroundColor: colors.background },
  }
}
