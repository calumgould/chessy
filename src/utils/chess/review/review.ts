import { Chess } from 'chess.js'

import analysisProfiles from '@/constants/settings'
import { gameReviewSchema } from '@/schemas/games'
import type { GameReview, ValidatedGameReview } from '@/types/games'
import type { DeepReadonly } from '@/types/readonly'
import { playUci } from '@/utils/chess/board/position'
import { isReviewPositionTerminal } from '@/utils/chess/board/status'

export { maxReviewPvPlies } from '@/schemas/games'

const validateGameReview = (value: unknown): ValidatedGameReview => {
  const review: DeepReadonly<GameReview> = gameReviewSchema.parse(value)

  const { profile, nodes, sourceMoves } = review

  if (nodes !== analysisProfiles[profile].nodes) {
    throw new Error('Game review node budget does not match its profile')
  }

  if (review.positions.length !== sourceMoves.length + 1) {
    throw new Error('Game review is incomplete')
  }

  const chess = new Chess()

  for (const [ply, position] of review.positions.entries()) {
    if (ply > 0) {
      playUci(chess, sourceMoves[ply - 1])
    }

    if (position.ply !== ply) {
      throw new Error('Invalid game review position')
    }

    const terminal = isReviewPositionTerminal(chess)

    if (position.lines.length === 0) {
      if (!terminal || position.bestMove !== null) {
        throw new Error('Game review position has no engine evidence')
      }

      continue
    }

    const { lines } = position

    for (const [index, line] of lines.entries()) {
      if (line.rank !== index + 1) {
        throw new Error('Invalid game review engine line')
      }

      const continuation = new Chess(chess.fen())

      for (const move of line.pv) {
        playUci(continuation, move)
      }
    }

    if (
      position.bestMove !== lines[0].pv[0] ||
      new Set(lines.map(line => line.pv[0])).size !== lines.length
    ) {
      throw new Error('Game review best move does not match its lines')
    }
  }

  return review as ValidatedGameReview
}

export default validateGameReview
