import { BottomSheetHandle, type BottomSheetModalProps, useBottomSheet } from '@gorhom/bottom-sheet'
import { type ComponentProps } from 'react'
import { Keyboard, View } from 'react-native'

import IconButton from '@/components/common/IconButton'
import VectorIcon from '@/components/common/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

type Props = ComponentProps<typeof BottomSheetHandle> & {
  handleComponent?: BottomSheetModalProps['handleComponent']
  onClose?: () => void
}

const BottomSheetCloseHandle = ({
  handleComponent: HandleComponent = BottomSheetHandle,
  onClose,
  ...handleProps
}: Props) => {
  const { close } = useBottomSheet()
  const { colors } = useAppTheme()

  return (
    <View style={{ minHeight: 44 }}>
      {HandleComponent ? <HandleComponent {...handleProps} /> : null}

      <IconButton
        icon={({ color, size }) => <VectorIcon name='close' color={color} size={size} />}
        iconColor={colors.onSurfaceVariant}
        style={{
          position: 'absolute',
          top: 0,
          right: Dimens.margin.small,
          margin: 0,
          width: 44,
          height: 44,
        }}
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
  )
}

export default BottomSheetCloseHandle
