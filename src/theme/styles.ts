import { useMemo } from 'react'
import { StyleSheet } from 'react-native'

import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { AppTheme } from '@/types/theme'

export const createCommonStyles = (colors: AppTheme['colors']) =>
  StyleSheet.create({
    raisedPanel: {
      backgroundColor: colors.elevation.level2,
      borderTopWidth: 1,
      borderTopColor: colors.outlineVariant,
      borderRadius: Dimens.radius.medium,
    },
    evaluationPill: {
      flexShrink: 1,
      color: colors.onEvaluation,
      backgroundColor: colors.evaluation,
      borderRadius: Dimens.radius.small,
      paddingHorizontal: Dimens.padding.small,
      paddingVertical: Dimens.padding.small / 2,
    },
    raisedButton: {
      borderRadius: Dimens.radius.small,
      borderTopWidth: 1,
      borderTopColor: colors.onPrimaryContainer,
      boxShadow: [
        {
          offsetX: 0,
          offsetY: 3,
          blurRadius: 4,
          color: colors.surfaceInset,
        },
      ],
    },
    raisedButtonDisabled: {
      borderTopWidth: 0,
      boxShadow: [],
    },
  })

export const useCommonStyles = () => {
  const { colors } = useAppTheme()

  return useMemo(() => createCommonStyles(colors), [colors])
}
