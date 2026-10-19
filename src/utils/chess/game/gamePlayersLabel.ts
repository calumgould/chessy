import type { BoardPlayers } from '@/types/boards'

const gamePlayersLabel = (players?: Partial<BoardPlayers>): string | null => {
  if (!players?.whitePlayer && !players?.blackPlayer) {
    return null
  }

  const white = players.whitePlayer ? `${players.whitePlayer} (White)` : 'White'
  const black = players.blackPlayer ? `${players.blackPlayer} (Black)` : 'Black'

  return `${white} vs ${black}`
}

export default gamePlayersLabel
