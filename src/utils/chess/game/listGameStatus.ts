import type { BoardPlayers } from '@/types/boards'
import type { GameStatus } from '@/types/games'
import { getBoardSummaryStatus } from '@/utils/chess/board/status'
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
    }
  }

  const label = getBoardSummaryStatus(fen)

  return { label, detail: null, inCheck: label.endsWith(' · Check') }
}

export default listGameStatus
