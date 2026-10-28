import MoveFeedback from '@/components/chess/analysis/MoveFeedback'
import type { ReviewDisplayProgress } from '@/types/games'

const GameReviewProgress = ({ progress }: { progress: ReviewDisplayProgress }) => (
  <MoveFeedback move={null} loading onCancel={progress.cancel} />
)

export default GameReviewProgress
