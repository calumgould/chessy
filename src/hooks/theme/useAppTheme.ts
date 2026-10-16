import { useTheme } from 'react-native-paper'

import type { AppTheme } from '@/types/theme'

export const useAppTheme = () => useTheme<AppTheme>()
