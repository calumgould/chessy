import type { BoardPlayers } from '@/types/boards'
import type { GameStatus } from '@/types/games'

export const gameResultDescriptions: Record<
  Exclude<GameStatus['reason'], 'declared' | 'resignation' | null>,
  string
> = {
  checkmate: 'The king is in check with no legal escape.',
  stalemate: 'The side to move is not in check, but has no legal moves.',
  'insufficient-material': 'Neither side has enough material to checkmate.',
}

export const getGameResultDescription = (status: GameStatus): string =>
  status.reason === 'resignation'
    ? `${status.result === '1-0' ? 'Black' : 'White'} resigned.`
    : status.reason && status.reason !== 'declared'
      ? gameResultDescriptions[status.reason]
      : `Saved result: ${status.result}.`

export const getGameResultLabel = (
  result: GameStatus['result'],
  players?: Partial<BoardPlayers>
): string => {
  if (result === '1/2-1/2') {
    return 'Draw'
  }

  if (result === '*') {
    return 'Unfinished'
  }

  const color = result === '1-0' ? 'White' : 'Black'
  const name = result === '1-0' ? players?.whitePlayer : players?.blackPlayer

  return name ? `${name} (${color}) wins` : `${color} wins`
}
