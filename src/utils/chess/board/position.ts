import { Chess, type Move, type Square } from 'chess.js'

import { uciMoveSchema } from '@/schemas/analysis'
import type { BoardHistoryEntry, BoardPosition, BoardRecord } from '@/types/boards'
import { colorToOrientation } from '@/utils/chess/board/orientation'

export const visibleMoves = (board: Pick<BoardRecord, 'moves' | 'cursor'>): string[] =>
  board.moves.slice(0, board.cursor)

export const positionKey = (board: Pick<BoardRecord, 'moves' | 'cursor'>): string =>
  JSON.stringify({ cursor: board.cursor, moves: visibleMoves(board) })

export const playUci = (chess: Chess, uci: string): Move => {
  if (!uciMoveSchema.safeParse(uci).success) {
    throw new Error('Invalid UCI move')
  }

  const from = uci.slice(0, 2)
  const to = uci.slice(2, 4)
  const promotion = uci[4]

  if (promotion && (chess.get(from as Square)?.type !== 'p' || !['1', '8'].includes(to[1]))) {
    throw new Error(`Illegal move: ${uci}`)
  }

  try {
    return chess.move({ from, to, promotion })
  } catch {
    throw new Error(`Illegal move: ${uci}`)
  }
}

export const replayMoves = (moves: readonly string[]): Chess => {
  const chess = new Chess()

  for (const move of moves) {
    playUci(chess, move)
  }

  return chess
}

export const getBoardPosition = (board: BoardRecord): BoardPosition => {
  const chess = replayMoves(visibleMoves(board))

  const legalMoves = chess.moves({ verbose: true }).map(move => ({
    uci: move.lan,
    from: move.from,
    to: move.to,
    promotion: move.promotion,
    san: move.san,
  }))

  return {
    positionKey: positionKey(board),
    moves: visibleMoves(board),
    fen: chess.fen(),
    squares: chess
      .board()
      .flat()
      .filter(piece => piece !== null),
    turn: colorToOrientation(chess.turn()),
    legalMoves,
    inCheck: chess.isCheck(),
    checkmate: chess.isCheckmate(),
    stalemate: chess.isStalemate(),
    insufficientMaterial: chess.isInsufficientMaterial(),
    threefoldClaimAvailable: chess.isThreefoldRepetition(),
    fiftyMoveClaimAvailable: chess.isDrawByFiftyMoves(),
    noLegalMoves: legalMoves.length === 0,
  }
}

export const getBoardHistory = (board: BoardRecord): BoardHistoryEntry[] => {
  const chess = new Chess()

  return board.moves.map((uci, index) => ({
    uci,
    san: playUci(chess, uci).san,
    ply: index + 1,
    visible: index < board.cursor,
  }))
}
