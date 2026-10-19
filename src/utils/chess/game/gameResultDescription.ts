import type { GameStatus } from '@/types/games'

export const gameResultDescriptions: Record<
  Exclude<GameStatus['reason'], 'declared' | null>,
  string
> = {
  checkmate: 'The king is in check with no legal escape.',
  stalemate: 'The side to move is not in check, but has no legal moves.',
  'insufficient-material': 'Neither side has enough material to checkmate.',
}

export const getGameResultDescription = (status: GameStatus): string =>
  status.reason && status.reason !== 'declared'
    ? gameResultDescriptions[status.reason]
    : `Saved result: ${status.result}.`

export const getGameResultLabel = (result: GameStatus['result']): string =>
  result === '1/2-1/2' ? 'Draw' : result === '1-0' ? 'White wins' : 'Black wins'
