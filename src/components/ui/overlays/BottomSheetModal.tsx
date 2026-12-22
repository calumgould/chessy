import {
  type BottomSheetModal as GorhomBottomSheetModal,
  BottomSheetView,
} from '@gorhom/bottom-sheet'
import { type ComponentProps, forwardRef } from 'react'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import Dimens from '@/theme/dimens'

import BaseBottomSheetModal, { type BaseBottomSheetModalProps } from './BaseBottomSheetModal'

export interface BottomSheetModalProps extends ComponentProps<typeof BottomSheetView> {
  baseProps?: Omit<BaseBottomSheetModalProps, 'children'>
  contentPadding?: number
}

const BottomSheetModal = forwardRef<GorhomBottomSheetModal, BottomSheetModalProps>(
  ({ children, baseProps, contentPadding = Dimens.padding.medium, style, ...viewProps }, ref) => {
    const insets = useSafeAreaInsets()

    return (
      <BaseBottomSheetModal ref={ref} {...baseProps}>
        <BottomSheetView
          {...viewProps}
          style={[
            {
              padding: contentPadding,
              paddingBottom: baseProps?.detached ? contentPadding : insets.bottom + contentPadding,
              gap: Dimens.margin.medium,
            },
            style,
          ]}
        >
          {children}
        </BottomSheetView>
      </BaseBottomSheetModal>
    )
  }
)

BottomSheetModal.displayName = 'BottomSheetModal'

export default BottomSheetModal
