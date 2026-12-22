import FontAwesome6 from '@expo/vector-icons/FontAwesome6'
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import type { ComponentProps } from 'react'
import type { StyleProp, TextStyle } from 'react-native'

import useAppTheme from '@/hooks/theme/useAppTheme'
import type { VectorIconName } from '@/types/icons'

export const iconFonts = MaterialCommunityIcons.font

type Props = {
  size?: number
  color?: string
  style?: StyleProp<TextStyle>
} & (
  | { family?: 'material'; name: VectorIconName }
  | { family: 'fontAwesomeSolid'; name: ComponentProps<typeof FontAwesome6>['name'] }
)

const VectorIcon = ({ family, name, size = 24, color, style }: Props) => {
  const { colors } = useAppTheme()

  const iconColor = color ?? colors.onSurface

  return family === 'fontAwesomeSolid' ? (
    <FontAwesome6 name={name} solid size={size} color={iconColor} style={style} />
  ) : (
    <MaterialCommunityIcons name={name} size={size} color={iconColor} style={style} />
  )
}

export default VectorIcon
