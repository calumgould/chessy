import { useTheme } from '@/components/ui/styles'
import type { AppTheme } from '@/types/theme'

const useAppTheme = () => useTheme<AppTheme>()

export default useAppTheme
