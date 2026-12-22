import * as position from '@/utils/chess/board/position'
import { createFeedbackGate, cursorFeedback } from '@/utils/chess/history/moveFeedback'

it('classifies only changed legal forward steps, including en passant and promotion captures', () => {
  expect(cursorFeedback(['e2e4'], 0, 1)).toEqual({ sound: 'move', haptic: true })
  expect(cursorFeedback(['e2e4', 'd7d5', 'e4d5'], 2, 3)).toEqual({ sound: 'capture', haptic: true })
  expect(cursorFeedback(['e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6'], 4, 5)).toEqual({
    sound: 'capture',
    haptic: true,
  })

  expect(
    cursorFeedback(['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2', 'b7a8q'], 8, 9)
  ).toEqual({ sound: 'capture', haptic: true })

  expect(cursorFeedback(['e2e4'], 1, 1)).toBeNull()
  expect(cursorFeedback(['e2e4'], 0, 2)).toBeNull()
})

it('uses navigation feedback for backwards, skips and scrubs, even adjacent scrubs', () => {
  const moves = ['e2e4', 'e7e5', 'g1f3']

  expect(cursorFeedback(moves, 2, 1)).toEqual({ sound: 'navigation', haptic: true })
  expect(cursorFeedback(moves, 0, 3)).toEqual({ sound: 'navigation', haptic: true })
  expect(cursorFeedback(moves, 0, 1, true)).toEqual({ sound: 'navigation', haptic: true })
})

it('uses prepared SAN for move feedback without replaying the game on each step', () => {
  const replay = jest.spyOn(position, 'replayMoves')

  try {
    expect(cursorFeedback(['e2e4'], 0, 1, false, 'e4')).toEqual({ sound: 'move', haptic: true })
    expect(cursorFeedback(['e2e4', 'd7d5', 'e4d5'], 2, 3, false, 'exd5')).toEqual({
      sound: 'capture',
      haptic: true,
    })

    expect(replay).not.toHaveBeenCalled()
  } finally {
    replay.mockRestore()
  }
})

it('throttles navigation only and has no initial delay', () => {
  const allow = createFeedbackGate()
  const navigation = { sound: 'navigation' as const, haptic: true }

  expect(allow(navigation, 0)).toBe(true)
  expect(allow(navigation, 99)).toBe(false)
  expect(allow({ sound: 'move', haptic: true }, 99)).toBe(true)
  expect(allow(navigation, 100)).toBe(true)
})
