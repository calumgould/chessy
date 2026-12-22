import type { ReactElement } from 'react'
import { TouchableRipple } from 'react-native-paper'

import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

type Props = {
  children: ReactElement
  onPress: () => void
  variant?: 'surface' | 'destructive'
  disabled?: boolean
  testID?: string
}

const RowAction = ({ children, onPress, variant, disabled, testID }: Props) => {
  const { colors } = useAppTheme()

  const destructive = variant === 'destructive'

  return (
    <TouchableRipple
      testID={testID}
      disabled={disabled}
      onPress={onPress}
      borderless={!destructive}
      style={
        destructive
          ? {
              justifyContent: 'center',
              alignItems: 'center',
              paddingHorizontal: Dimens.padding.large,
              backgroundColor: colors.error,
              minWidth: 48,
            }
          : {
              borderRadius: Dimens.radius.medium,
              backgroundColor: variant === 'surface' ? colors.surface : undefined,
            }
      }
    >
      {children}
    </TouchableRipple>
  )
}

export default RowAction
