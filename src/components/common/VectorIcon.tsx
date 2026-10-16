import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'

import { useAppTheme } from '@/hooks/theme/useAppTheme'
import type { VectorIconName } from '@/types/icons'

type Props = {
  name: VectorIconName
  size?: number
  color?: string
}

export const VectorIcon = ({ name, size = 24, color }: Props) => {
  const { colors } = useAppTheme()

  return <MaterialCommunityIcons name={name} size={size} color={color ?? colors.onSurface} />
}
