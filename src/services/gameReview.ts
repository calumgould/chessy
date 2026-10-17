import { Chess } from 'chess.js'

import { analysisProfiles } from '@/constants/settings'
import type { BoardRecord } from '@/types/boards'
import type { ValidatedGameReview, ReviewPosition, ReviewProgress } from '@/types/games'
import type { AnalysisProfile } from '@/types/settings'
import { validateAnalysisEvidence } from '@/utils/chess/analysisEvidence'
import { gameReviewVersion } from '@/utils/chess/gameSchemas'
import { maxGamePlies } from '@/utils/chess/pgn'
import { playUci, positionKey, replayMoves } from '@/utils/chess/position'
import { maxReviewPvPlies, validateGameReview } from '@/utils/chess/review'

import { analyzePosition } from './stockfish'

let runSequence = 0

export const runGameReview = async (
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

    if (chess.moves().length === 0 || chess.isInsufficientMaterial()) {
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

      positions.push({
        ply,
        bestMove: evidence.bestMove,
        lines: evidence.lines.map(({ moves: _moves, ...line }) => ({
          ...line,
          score: { ...line.score },
          pv: line.pv.slice(0, maxReviewPvPlies),
        })),
      })
    }

    onProgress?.({ completedPositions: positions.length, totalPositions, ply })
  }

  if (signal.aborted) {
    return null
  }

  return validateGameReview({
    version: gameReviewVersion,
    engineVersion: 'Stockfish 19 (sf_19 edb0d9db6731067ec50ce619ff372b463bc4dd5d)',
    profile,
    nodes,
    sourceMoves,
    createdAt: Date.now(),
    positions,
  })
}
