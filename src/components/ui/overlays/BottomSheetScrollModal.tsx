import { type BottomSheetModal, BottomSheetScrollView } from '@gorhom/bottom-sheet'
import { type ComponentProps, forwardRef } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import Dimens from '@/theme/dimens'

import BaseBottomSheetModal, { type BaseBottomSheetModalProps } from './BaseBottomSheetModal'

export interface BottomSheetScrollModalProps extends ComponentProps<typeof BottomSheetScrollView> {
  baseProps?: Omit<BaseBottomSheetModalProps, 'children'>
  contentPadding?: number
}

const BottomSheetScrollModal = forwardRef<BottomSheetModal, BottomSheetScrollModalProps>(
  (
    {
      children,
      baseProps,
      contentPadding = Dimens.padding.medium,
      contentContainerStyle,
      ...scrollViewProps
    },
    ref
  ) => {
    const insets = useSafeAreaInsets()

    return (
      <BaseBottomSheetModal ref={ref} {...baseProps}>
        <BottomSheetScrollView
          keyboardShouldPersistTaps='handled'
          {...scrollViewProps}
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={[
            {
              padding: contentPadding,
              paddingBottom: baseProps?.detached ? contentPadding : insets.bottom + contentPadding,
              gap: Dimens.margin.medium,
            },
            contentContainerStyle,
          ]}
        >
          {children}
        </BottomSheetScrollView>
      </BaseBottomSheetModal>
    )
  }
)

BottomSheetScrollModal.displayName = 'BottomSheetScrollModal'

export default BottomSheetScrollModal
