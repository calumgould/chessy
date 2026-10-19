import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { type ComponentProps, forwardRef } from 'react'
import { View } from 'react-native'

import GameReviewSummary from '@/components/chess/review/GameReviewSummary'
import BottomSheetScrollModal from '@/components/common/bottom-sheet/BottomSheetScrollModal'
import IconButton from '@/components/common/IconButton'
import VectorIcon from '@/components/common/VectorIcon'
import Dimens from '@/theme/dimens'

const GameReviewSummaryModal = forwardRef<
  BottomSheetModal,
  {
    counts: ComponentProps<typeof GameReviewSummary>['counts'] | null
    onClose: () => void
    onPresentedChange: (presented: boolean) => void
  }
>(({ counts, onClose, onPresentedChange }, ref) => (
  <BottomSheetScrollModal
    ref={ref}
    contentPadding={Dimens.padding.extraLarge}
    baseProps={{ detached: true, handleComponent: null, onPresentedChange }}
  >
    <View style={{ alignItems: 'flex-end' }}>
      <IconButton
        testID='review-summary-close'
        icon={({ color, size }) => <VectorIcon name='close' color={color} size={size} />}
        style={{ margin: 0 }}
        onPress={onClose}
      />
    </View>

    {counts ? <GameReviewSummary counts={counts} /> : null}
  </BottomSheetScrollModal>
))

GameReviewSummaryModal.displayName = 'GameReviewSummaryModal'

export default GameReviewSummaryModal
