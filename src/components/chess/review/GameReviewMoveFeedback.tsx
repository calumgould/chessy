import MoveFeedback from '@/components/chess/analysis/MoveFeedback'
import type { ReviewedMove } from '@/types/games'

const GameReviewMoveFeedback = ({
  move,
  title,
  summary,
  onRetry,
  retryDisabled,
}: {
  title?: string
  summary?: string
  onRetry?: () => void
  retryDisabled?: boolean
  move: ReviewedMove | null
}) => (
  <MoveFeedback
    move={move}
    title={title}
    summary={summary}
    onRetry={onRetry}
    retryDisabled={retryDisabled}
    emptyDescription='Select a move below for feedback'
  />
)

export default GameReviewMoveFeedback
