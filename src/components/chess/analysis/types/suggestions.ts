import type useBoardAnalysis from '@/hooks/chess/useBoardAnalysis'
import type { BoardPosition } from '@/types/boards'

export type SuggestionActions = {
  position: BoardPosition
  onPlayMove: (uci: string) => void
}

export type Explanation = NonNullable<ReturnType<typeof useBoardAnalysis>['explanation']>
