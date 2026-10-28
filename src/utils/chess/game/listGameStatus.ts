import { Chess } from 'chess.js'

import type { BoardPlayers } from '@/types/boards'
import type { GameStatus } from '@/types/games'
import { getGameResultLabel } from '@/utils/chess/game/gameResultDescription'

const listGameStatus = (status: GameStatus, fen: string, players?: Partial<BoardPlayers>) => {
  if (status.finished) {
    const reason = {
      checkmate: 'Checkmate',
      stalemate: 'Stalemate',
      'insufficient-material': 'Insufficient material',
      declared: 'Declared result',
      resignation: 'Resignation',
    }[status.reason]

    return {
      label: getGameResultLabel(status.result, players),
      detail: reason,
      inCheck: false,
      turn: null,
    }
  }

  const chess = new Chess(fen)
  const label = `${chess.turn() === 'w' ? 'White' : 'Black'} to move`

  return {
    label,
    detail: null,
    inCheck: chess.isCheck(),
    turn: chess.turn() === 'w' ? 'white' : 'black',
  }
}

export default listGameStatus
