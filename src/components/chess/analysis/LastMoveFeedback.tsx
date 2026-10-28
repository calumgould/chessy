import MoveFeedback from '@/components/chess/analysis/MoveFeedback'
import type { LastMoveFeedbackState } from '@/hooks/chess/useBoardAnalysis'
import { formatMoveLabel } from '@/utils/chess/history/formatMoveLabel'

const LastMoveFeedback = ({
  feedback,
  san,
  ply,
  onRetry,
}: {
  feedback: LastMoveFeedbackState
  san: string
  ply: number
  onRetry: () => void
}) => {
  const { move, status } = feedback

  return (
    <MoveFeedback
      move={move}
      title={formatMoveLabel(ply, san, { numberBlackMoves: true })}
      loading={status === 'analyzing'}
      summary={
        status === 'error' || status === 'unavailable'
          ? 'Feedback unavailable. Try again.'
          : status === 'idle'
            ? 'Open this board to resume feedback.'
            : undefined
      }
      onRetry={status === 'error' || status === 'unavailable' ? onRetry : undefined}
    />
  )
}

export default LastMoveFeedback
