import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { type ComponentProps, forwardRef } from 'react'

import GameReviewSummary from '@/components/chess/review/GameReviewSummary'
import BottomSheetScrollModal from '@/components/common/bottom-sheet/BottomSheetScrollModal'

const GameReviewSummaryModal = forwardRef<
  BottomSheetModal,
  {
    counts: ComponentProps<typeof GameReviewSummary>['counts'] | null
    players?: ComponentProps<typeof GameReviewSummary>['players']
    onClose: () => void
    onPresentedChange: (presented: boolean) => void
  }
>(({ counts, players, onClose, onPresentedChange }, ref) => (
  <BottomSheetScrollModal
    ref={ref}
    baseProps={{
      title: 'Game Review',
      detached: true,
      handleComponent: null,
      onClose,
      onPresentedChange,
    }}
  >
    {counts ? <GameReviewSummary counts={counts} players={players} /> : null}
  </BottomSheetScrollModal>
))

GameReviewSummaryModal.displayName = 'GameReviewSummaryModal'

export default GameReviewSummaryModal
