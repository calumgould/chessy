import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { type ComponentProps, forwardRef } from 'react'

import AnalysisPanel from '@/components/chess/analysis/AnalysisPanel'
import BottomSheetScrollModal from '@/components/common/bottom-sheet/BottomSheetScrollModal'

const SuggestedMovesModal = forwardRef<BottomSheetModal, ComponentProps<typeof AnalysisPanel>>(
  (props, ref) => (
    <BottomSheetScrollModal ref={ref} baseProps={{ title: 'Suggested moves' }}>
      <AnalysisPanel {...props} />
    </BottomSheetScrollModal>
  )
)

SuggestedMovesModal.displayName = 'SuggestedMovesModal'

export default SuggestedMovesModal
