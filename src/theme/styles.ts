import { useMemo } from 'react'
import { StyleSheet } from 'react-native'

import useAppTheme from '@/hooks/theme/useAppTheme'
import type { AppTheme } from '@/types/theme'

import Dimens from './dimens'

export const createCommonStyles = (colors: AppTheme['colors']) =>
  StyleSheet.create({
    raisedPanel: {
      backgroundColor: colors.elevation.level2,
      borderTopWidth: 1,
      borderTopColor: 'transparent',
      borderRadius: Dimens.radius.medium,
      boxShadow: [{ offsetX: 0, offsetY: 3, blurRadius: 9, color: '#00000022' }],
    },
    evaluationPill: {
      flexShrink: 1,
      color: colors.onEvaluation,
      backgroundColor: colors.evaluation,
      borderRadius: Dimens.radius.small,
      paddingHorizontal: Dimens.padding.small,
      paddingVertical: Dimens.padding.small / 2,
    },
    compactIconButton: {
      margin: 0,
      width: Dimens.control.iconButton,
      height: Dimens.control.iconButton,
    },
    raisedButton: {
      borderRadius: Dimens.radius.small,
      borderTopWidth: 1,
      borderTopColor: 'transparent',
      boxShadow: [],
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
