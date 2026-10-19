import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { type ComponentProps, forwardRef } from 'react'

import GameReviewSummary from '@/components/chess/review/GameReviewSummary'
import BottomSheetScrollModal from '@/components/common/bottom-sheet/BottomSheetScrollModal'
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
    baseProps={{ detached: true, handleComponent: null, onClose, onPresentedChange }}
  >
    {counts ? <GameReviewSummary counts={counts} /> : null}
  </BottomSheetScrollModal>
))

GameReviewSummaryModal.displayName = 'GameReviewSummaryModal'

export default GameReviewSummaryModal
