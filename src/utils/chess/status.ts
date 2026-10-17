import { Chess } from 'chess.js'

import type { BoardPosition, BoardRecord } from '@/types/boards'
import type { GameStatus } from '@/types/games'

import { playUci, replayMoves } from './position'

const legalGameStatus = (chess: Chess): GameStatus => {
  if (chess.isCheckmate()) {
    return { finished: true, result: chess.turn() === 'w' ? '0-1' : '1-0', reason: 'checkmate' }
  }

  if (chess.isStalemate()) {
    return { finished: true, result: '1/2-1/2', reason: 'stalemate' }
  }

  if (chess.isInsufficientMaterial()) {
    return { finished: true, result: '1/2-1/2', reason: 'insufficient-material' }
  }

  return { finished: false, result: '*', reason: null }
}

/** Only the full saved line and declared result can finish the owning game. */
export const getGameStatus = (
  sourceMoves: readonly string[],
  headers?: Readonly<Record<string, string>>
): GameStatus => {
  const legal = legalGameStatus(replayMoves(sourceMoves))

  if (legal.finished) {
    return legal
  }

  const result = Object.entries(headers ?? {}).find(([key]) => key.toLowerCase() === 'result')?.[1]

  return result === '1-0' || result === '0-1' || result === '1/2-1/2'
    ? { finished: true, result, reason: 'declared' }
    : legal
}

export const isFinishedBoard = (board: BoardRecord): boolean =>
  (board.gameStatus ?? getGameStatus(board.moves)).finished

export const isCompletedGame = (currentFen: string, remainingMoves: readonly string[]): boolean => {
  const latest = new Chess(currentFen)

  for (const move of remainingMoves) {
    playUci(latest, move)
  }

  return legalGameStatus(latest).finished
}

export const getBoardStatus = (position: BoardPosition): string => {
  let status = `${position.turn === 'white' ? 'White' : 'Black'} to move`

  if (position.checkmate) {
    status = `Checkmate · ${position.turn === 'white' ? 'Black' : 'White'} wins`
  } else if (position.stalemate) {
    status = 'Stalemate · Draw'
  } else if (position.inCheck) {
    status += ' · Check'
  }

  return status
}

export const getBoardSummaryStatus = (fen: string): string => {
  const preview = new Chess(fen)
  let status = `${preview.turn() === 'w' ? 'White' : 'Black'} to move`

  if (preview.isCheckmate()) {
    status = 'Checkmate'
  } else if (preview.isStalemate()) {
    status = 'Stalemate'
  } else if (preview.isCheck()) {
    status += ' · Check'
  }

  return status
}
