import type { ReactNode } from 'react'
import { type StyleProp, View, type ViewStyle } from 'react-native'

import { VectorIcon } from '@/components/common/VectorIcon'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'

type Props = {
  preview: ReactNode
  previewStyle: Pick<ViewStyle, 'width' | 'maxWidth'>
  style?: StyleProp<ViewStyle>
  contentStyle?: StyleProp<ViewStyle>
  children: ReactNode
}

export const BoardPreviewRow = ({
  preview,
  previewStyle,
  style,
  contentStyle,
  children,
}: Props) => {
  const { colors } = useAppTheme()

  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: Dimens.spacing.medium,
          paddingVertical: Dimens.spacing.medium,
        },
        style,
      ]}
    >
      <View
        style={[{ borderRadius: Dimens.layout.cornerRadius / 2, overflow: 'hidden' }, previewStyle]}
      >
        {preview}
      </View>

      <View style={[{ flex: 1, minWidth: 0, gap: Dimens.spacing.small }, contentStyle]}>
        {children}
      </View>

      <VectorIcon name='chevron-right' color={colors.primary} />
    </View>
  )
}
