import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetScrollView,
  BottomSheetView,
} from '@gorhom/bottom-sheet'
import { forwardRef, type ReactNode, useCallback } from 'react'
import { useWindowDimensions } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'

export const SheetModal = forwardRef<
  BottomSheetModal,
  {
    children: ReactNode
    onDismiss?: () => void
    onPresentedChange?: (presented: boolean) => void
    scroll?: boolean
    keyboard?: boolean
    detached?: boolean
    showHandle?: boolean
    contentPadding?: number
  }
>(
  (
    {
      children,
      onDismiss,
      onPresentedChange,
      scroll = false,
      keyboard = false,
      detached = false,
      showHandle = true,
      contentPadding = Dimens.spacing.medium,
    },
    ref
  ) => {
    const { colors } = useAppTheme()
    const insets = useSafeAreaInsets()
    const { height } = useWindowDimensions()
    const bottomInset = detached ? insets.bottom + Dimens.spacing.medium : 0
    const backdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop {...props} appearsOnIndex={0} disappearsOnIndex={-1} opacity={0.5} />
      ),
      []
    )
    const contentStyle = {
      padding: contentPadding,
      paddingBottom: detached ? contentPadding : insets.bottom + contentPadding,
      gap: Dimens.spacing.medium,
    }

    return (
      <BottomSheetModal
        ref={ref}
        enableDynamicSizing
        detached={detached}
        bottomInset={bottomInset}
        style={
          detached
            ? {
                marginLeft: insets.left + Dimens.spacing.medium,
                marginRight: insets.right + Dimens.spacing.medium,
              }
            : undefined
        }
        keyboardBehavior='interactive'
        keyboardBlurBehavior='restore'
        enableBlurKeyboardOnGesture={keyboard}
        enablePanDownToClose
        topInset={detached ? insets.top + Dimens.spacing.medium : insets.top}
        maxDynamicContentSize={detached ? undefined : Math.max(0, height - insets.top)}
        backgroundStyle={{ backgroundColor: colors.surface }}
        handleComponent={showHandle ? undefined : null}
        handleIndicatorStyle={{ backgroundColor: colors.outlineVariant }}
        backdropComponent={backdrop}
        onChange={index => onPresentedChange?.(index >= 0)}
        onDismiss={() => {
          onPresentedChange?.(false)
          onDismiss?.()
        }}
      >
        {scroll ? (
          <BottomSheetScrollView
            keyboardShouldPersistTaps='handled'
            contentContainerStyle={contentStyle}
          >
            {children}
          </BottomSheetScrollView>
        ) : (
          <BottomSheetView style={contentStyle}>{children}</BottomSheetView>
        )}
      </BottomSheetModal>
    )
  }
)

SheetModal.displayName = 'SheetModal'
