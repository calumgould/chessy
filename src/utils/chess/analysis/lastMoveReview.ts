import { Chess } from 'chess.js'

import type { AnalysisState } from '@/types/analysis'
import type { BoardRecord } from '@/types/boards'
import { playUci, positionKey, replayMoves, visibleMoves } from '@/utils/chess/board/position'
import matchOpeningPrefixes from '@/utils/chess/game/openings'
import { deriveMoveReview } from '@/utils/chess/review/moveReview'

import validateAnalysisEvidence from './analysisEvidence'

type AnalysisBoard = Pick<BoardRecord, 'id' | 'moves' | 'cursor'>

export const validateCompletedAnalysis = (board: AnalysisBoard, snapshot: AnalysisState) => {
  const { analysis, identity } = snapshot

  if (
    !analysis?.complete ||
    !identity ||
    identity.boardId !== board.id ||
    identity.positionKey !== positionKey(board)
  ) {
    return null
  }

  try {
    return validateAnalysisEvidence(replayMoves(visibleMoves(board)), analysis, identity)
  } catch {
    return null
  }
}

const deriveLastMoveReview = (
  board: AnalysisBoard,
  before: AnalysisState,
  after: AnalysisState
) => {
  if (board.cursor < 1) {
    return null
  }

  const previous = { ...board, cursor: board.cursor - 1 }
  const beforeEvidence = validateCompletedAnalysis(previous, before)
  const afterEvidence = validateCompletedAnalysis(board, after)

  if (!beforeEvidence || !afterEvidence) {
    return null
  }

  const moves = visibleMoves(board)
  const root = replayMoves(moves.slice(0, -1))
  const current = new Chess(root.fen())
  const played = playUci(current, moves[moves.length - 1])

  return deriveMoveReview(
    { before: root, after: current, played },
    beforeEvidence,
    afterEvidence,
    board.cursor,
    matchOpeningPrefixes(moves).at(-1) ?? null
  )
}

export default deriveLastMoveReview
