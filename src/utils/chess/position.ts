import { Chess, type Move } from 'chess.js'

import type { BoardHistoryEntry, BoardPosition, BoardRecord } from '@/types/boards'

export const visibleMoves = (board: BoardRecord): string[] => board.moves.slice(0, board.cursor)

export const positionKey = (board: BoardRecord): string =>
  JSON.stringify({ cursor: board.cursor, moves: visibleMoves(board) })

export const playUci = (chess: Chess, uci: string): Move => {
  if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci)) {
    throw new Error('Invalid UCI move')
  }

  const legal = chess.moves({ verbose: true }).find(move => move.lan === uci)

  if (!legal) {
    throw new Error(`Illegal move: ${uci}`)
  }

  return chess.move({ from: legal.from, to: legal.to, promotion: legal.promotion })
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
    turn: chess.turn() === 'w' ? ('white' as const) : ('black' as const),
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
