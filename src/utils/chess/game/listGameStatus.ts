import type { GameStatus } from '@/types/games'
import { getBoardSummaryStatus } from '@/utils/chess/board/status'
import { getGameResultLabel } from '@/utils/chess/game/gameResultDescription'

const listGameStatus = (status: GameStatus, fen: string) => {
  if (status.finished) {
    const reason = {
      checkmate: 'Checkmate',
      stalemate: 'Stalemate',
      'insufficient-material': 'Insufficient material',
      declared: 'Declared result',
    }[status.reason]

    return {
      label: getGameResultLabel(status.result),
      detail: `${reason} · ${status.result}`,
      inCheck: false,
    }
  }

  const label = getBoardSummaryStatus(fen)

  return { label, detail: null, inCheck: label.endsWith(' · Check') }
}

export default listGameStatus
