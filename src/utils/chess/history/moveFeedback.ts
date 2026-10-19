import type { MoveFeedback } from '@/types/feedback'
import { playUci, replayMoves } from '@/utils/chess/board/position'

export const cursorFeedback = (
  moves: readonly string[],
  from: number,
  to: number,
  jump = false,
  san?: string
): MoveFeedback | null => {
  if (from === to || from < 0 || to < 0 || from > moves.length || to > moves.length) {
    return null
  }

  if (jump || to !== from + 1) {
    return { sound: 'navigation', haptic: true }
  }

  const capture =
    san !== undefined
      ? san.includes('x')
      : Boolean(playUci(replayMoves(moves.slice(0, from)), moves[from]).captured)

  return { sound: capture ? 'capture' : 'move', haptic: true }
}

export const createFeedbackGate = () => {
  let lastNavigation = -Infinity

  return (event: MoveFeedback, now: number) => {
    if (event.sound !== 'navigation') {
      return true
    }

    if (now - lastNavigation < 100) {
      return false
    }

    lastNavigation = now

    return true
  }
}
