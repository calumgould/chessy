import { Chess } from 'chess.js'

import analysisProfiles from '@/constants/settings'
import stockfish from '@/constants/stockfish'
import { gameReviewVersion, reviewPositionSchema } from '@/schemas/games'
import type { BoardRecord } from '@/types/boards'
import type { ValidatedGameReview, ReviewPosition, ReviewProgress } from '@/types/games'
import type { AnalysisProfile } from '@/types/settings'
import validateAnalysisEvidence from '@/utils/chess/analysis/analysisEvidence'
import { playUci, positionKey, replayMoves } from '@/utils/chess/board/position'
import { isReviewPositionTerminal } from '@/utils/chess/board/status'
import { maxGamePlies } from '@/utils/chess/game/pgn'
import validateGameReview, { maxReviewPvPlies } from '@/utils/chess/review/review'

import analyzePosition from './stockfish'

let runSequence = 0

const runGameReview = async (
  input: { boardId: string; sourceMoves: readonly string[]; profile: AnalysisProfile },
  signal: AbortSignal,
  onProgress?: (progress: ReviewProgress) => void
): Promise<ValidatedGameReview | null> => {
  if (signal.aborted) {
    return null
  }

  const { boardId, profile } = input
  const sourceMoves = [...input.sourceMoves]

  if (!sourceMoves.length || sourceMoves.length > maxGamePlies) {
    throw new Error('Review needs between 1 and 4,096 saved half-moves.')
  }

  replayMoves(sourceMoves)

  const run = ++runSequence
  const nodes = analysisProfiles[profile].nodes
  const positions: ReviewPosition[] = []
  const chess = new Chess()
  const totalPositions = sourceMoves.length + 1

  onProgress?.({ completedPositions: 0, totalPositions, ply: 0 })

  for (let ply = 0; ply < totalPositions; ply++) {
    if (signal.aborted) {
      return null
    }

    if (ply > 0) {
      playUci(chess, sourceMoves[ply - 1])
    }

    if (isReviewPositionTerminal(chess)) {
      positions.push({ ply, bestMove: null, lines: [] })
    } else {
      const board: BoardRecord = {
        id: boardId,
        name: '',
        moves: sourceMoves.slice(0, ply),
        cursor: ply,
        orientation: 'white',
        createdAt: 0,
        updatedAt: 0,
      }
      const identity = {
        boardId: board.id,
        positionKey: positionKey(board),
        requestId: `review-${run}-${ply}`,
      }
      const result = await analyzePosition(identity, [...board.moves], nodes, signal)

      if (signal.aborted) {
        return null
      }

      const evidence = result?.complete ? validateAnalysisEvidence(chess, result, identity) : null

      if (!evidence) {
        throw new Error('No usable review evidence. Retry or choose a deeper analysis profile.')
      }

      positions.push(
        reviewPositionSchema.parse({
          ply,
          bestMove: evidence.bestMove,
          lines: evidence.lines.map(({ moves: _moves, ...line }) => ({
            ...line,
            score: { ...line.score },
            pv: line.pv.slice(0, maxReviewPvPlies),
          })),
        })
      )
    }

    onProgress?.({ completedPositions: positions.length, totalPositions, ply })
  }

  if (signal.aborted) {
    return null
  }

  return validateGameReview({
    version: gameReviewVersion,
    engineVersion: stockfish.reviewVersion,
    profile,
    nodes,
    sourceMoves,
    createdAt: Date.now(),
    positions,
  })
}

export default runGameReview
