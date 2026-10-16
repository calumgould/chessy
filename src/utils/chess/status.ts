import { Chess } from 'chess.js'

import type { BoardPosition } from '@/types/boards'

import { playUci } from './position'

export const isCompletedGame = (currentFen: string, remainingMoves: readonly string[]): boolean => {
  const latest = new Chess(currentFen)

  for (const move of remainingMoves) {
    playUci(latest, move)
  }

  return latest.isCheckmate() || latest.isStalemate() || latest.isInsufficientMaterial()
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
