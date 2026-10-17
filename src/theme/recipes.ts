import type { ViewStyle } from 'react-native'

import { Dimens } from '@/theme/dimens'
import type { AppTheme } from '@/types/theme'

export const raisedPanelStyle = ({ colors }: AppTheme): ViewStyle => ({
  backgroundColor: colors.elevation.level2,
  borderTopWidth: 1,
  borderTopColor: colors.outlineVariant,
  borderBottomWidth: 3,
  borderBottomColor: colors.surfaceInset,
  borderRadius: Dimens.layout.cornerRadius,
})

export const raisedPrimaryPlayStyle = ({ colors }: AppTheme, disabled = false): ViewStyle => ({
  borderRadius: Dimens.layout.cornerRadius / 2,
  marginHorizontal: Dimens.spacing.small / 2,
  borderTopWidth: disabled ? 0 : 1,
  borderTopColor: colors.onPrimaryContainer,
  borderBottomWidth: disabled ? 0 : 3,
  borderBottomColor: colors.primaryEdge,
  boxShadow: disabled
    ? []
    : [
        {
          offsetX: 0,
          offsetY: 3,
          blurRadius: 4,
          color: colors.surfaceInset,
        },
      ],
})
