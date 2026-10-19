import { useTheme } from 'react-native-paper'

import type { AppTheme } from '@/types/theme'

const useAppTheme = () => useTheme<AppTheme>()

export default useAppTheme
