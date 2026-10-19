import { BottomSheetHandle, type BottomSheetModalProps, useBottomSheet } from '@gorhom/bottom-sheet'
import { type ComponentProps } from 'react'
import { Keyboard, View } from 'react-native'
import { Text } from 'react-native-paper'

import IconButton from '@/components/common/IconButton'
import VectorIcon from '@/components/common/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

type Props = ComponentProps<typeof BottomSheetHandle> & {
  handleComponent?: BottomSheetModalProps['handleComponent']
  onClose?: () => void
  title?: string
}

const BottomSheetCloseHandle = ({
  handleComponent: HandleComponent = BottomSheetHandle,
  onClose,
  title,
  ...handleProps
}: Props) => {
  const { close } = useBottomSheet()
  const { colors } = useAppTheme()

  return (
    <View>
      {HandleComponent ? <HandleComponent {...handleProps} /> : null}

      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'flex-end',
          gap: Dimens.margin.small,
          paddingHorizontal: Dimens.padding.medium,
          paddingTop: Dimens.padding.small,
        }}
      >
        {title ? (
          <Text variant='titleLarge' accessibilityRole='header' style={{ flex: 1 }}>
            {title}
          </Text>
        ) : null}

        <IconButton
          accessibilityLabel={title ? `Close ${title}` : 'Close sheet'}
          icon={({ color, size }) => <VectorIcon name='close' color={color} size={size} />}
          iconColor={colors.onSurfaceVariant}
          style={{ margin: 0, width: 44, height: 44 }}
          onPress={() => {
            Keyboard.dismiss()

            if (onClose) {
              onClose()
            } else {
              close()
            }
          }}
        />
      </View>
    </View>
  )
}

export default BottomSheetCloseHandle
