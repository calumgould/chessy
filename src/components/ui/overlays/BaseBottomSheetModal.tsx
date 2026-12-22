import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  type BottomSheetHandleProps,
  BottomSheetModal,
  type BottomSheetModalProps,
} from '@gorhom/bottom-sheet'
import { forwardRef, useCallback } from 'react'
import { type StyleProp, useWindowDimensions, type ViewStyle } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

import BottomSheetCloseHandle from './BottomSheetCloseHandle'

export interface BaseBottomSheetModalProps extends BottomSheetModalProps {
  onClose?: () => void
  title?: string
  headerContentStyle?: StyleProp<ViewStyle>
  onPresentedChange?: (presented: boolean) => void
}

const BaseBottomSheetModal = forwardRef<BottomSheetModal, BaseBottomSheetModalProps>(
  (
    {
      children,
      detached = false,
      handleComponent,
      onClose,
      title,
      headerContentStyle,
      onChange,
      onDismiss,
      onPresentedChange,
      ...modalProps
    },
    ref
  ) => {
    const { colors } = useAppTheme()
    const insets = useSafeAreaInsets()
    const { height } = useWindowDimensions()

    const backdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.5} />
      ),
      []
    )

    const handle = useCallback(
      (props: BottomSheetHandleProps) => (
        <BottomSheetCloseHandle
          {...props}
          handleComponent={handleComponent}
          onClose={onClose}
          title={title}
          headerContentStyle={headerContentStyle}
        />
      ),
      [handleComponent, onClose, title, headerContentStyle]
    )

    return (
      <BottomSheetModal
        ref={ref}
        accessible={false}
        enableDynamicSizing
        enablePanDownToClose
        detached={detached}
        topInset={detached ? insets.top + Dimens.margin.medium : insets.top}
        bottomInset={detached ? insets.bottom + Dimens.margin.medium : 0}
        maxDynamicContentSize={detached ? undefined : Math.max(0, height - insets.top)}
        style={
          detached
            ? {
                marginLeft: insets.left + Dimens.margin.medium,
                marginRight: insets.right + Dimens.margin.medium,
              }
            : undefined
        }
        keyboardBehavior='interactive'
        keyboardBlurBehavior='restore'
        enableBlurKeyboardOnGesture={false}
        backgroundStyle={{ backgroundColor: colors.surface }}
        handleIndicatorStyle={{ backgroundColor: colors.outlineVariant }}
        backdropComponent={backdrop}
        {...modalProps}
        handleComponent={handle}
        onChange={(index, position, type) => {
          onPresentedChange?.(index >= 0)
          onChange?.(index, position, type)
        }}
        onDismiss={() => {
          onPresentedChange?.(false)
          onDismiss?.()
        }}
      >
        {children}
      </BottomSheetModal>
    )
  }
)

BaseBottomSheetModal.displayName = 'BaseBottomSheetModal'

export default BaseBottomSheetModal
