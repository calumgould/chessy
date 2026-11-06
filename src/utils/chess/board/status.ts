import { Chess } from 'chess.js'

import type { BoardOrientation, BoardPosition } from '@/types/boards'
import type { GameStatus } from '@/types/games'
import formatLabel from '@/utils/formatLabel'

import { colorToOrientation, getOppositeOrientation } from './orientation'
import { replayMoves } from './position'

export const legalGameStatus = (chess: Chess): GameStatus => {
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

export const getGameStatus = (
  sourceMoves: readonly string[],
  headers?: Readonly<Record<string, string>>,
  resignedSide?: BoardOrientation | null
): GameStatus => {
  const chess = replayMoves(sourceMoves)

  if (resignedSide) {
    return {
      finished: true,
      result: resignedSide === 'white' ? '0-1' : '1-0',
      reason: 'resignation',
    }
  }

  const legal = legalGameStatus(chess)

  if (legal.finished) {
    return legal
  }

  const result = Object.entries(headers ?? {}).find(([key]) => key.toLowerCase() === 'result')?.[1]

  return result === '1-0' || result === '0-1' || result === '1/2-1/2'
    ? { finished: true, result, reason: 'declared' }
    : legal
}

export const isGameCompleted = (
  game: { completed?: boolean } & (
    { gameStatus: GameStatus } | { gameStatus?: GameStatus; moves: readonly string[] }
  )
): boolean =>
  game.completed ??
  ('moves' in game
    ? (game.gameStatus ?? getGameStatus(game.moves)).finished
    : game.gameStatus.finished)

export const isReviewPositionTerminal = (chess: Chess): boolean =>
  chess.moves().length === 0 || chess.isInsufficientMaterial()

export const isTerminalDraw = (chess: Chess): boolean =>
  chess.isStalemate() || chess.isInsufficientMaterial()

export const getBoardStatus = (position: BoardPosition): string => {
  let status = `${formatLabel(position.turn)} to move`

  if (position.checkmate) {
    status = `Checkmate · ${formatLabel(getOppositeOrientation(position.turn))} wins`
  } else if (position.stalemate) {
    status = 'Stalemate · Draw'
  } else if (position.inCheck) {
    status += ' · Check'
  }

  return status
}

export const getBoardSummaryStatus = (fen: string): string => {
  const preview = new Chess(fen)
  let status = `${formatLabel(colorToOrientation(preview.turn()))} to move`

  if (preview.isCheckmate()) {
    status = 'Checkmate'
  } else if (preview.isStalemate()) {
    status = 'Stalemate'
  } else if (preview.isCheck()) {
    status += ' · Check'
  }

  return status
}
