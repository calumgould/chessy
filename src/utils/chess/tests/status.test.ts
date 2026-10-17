import { DEFAULT_POSITION } from 'chess.js'

import { getGameStatus, isCompletedGame } from '@/utils/chess/status'

test.each(['1-0', '0-1', '1/2-1/2'] as const)(
  'declared result %s finishes without claiming mate',
  result => {
    expect(getGameStatus(['e2e4'], { result })).toEqual({
      finished: true,
      result,
      reason: 'declared',
    })
  }
)

test('legal final outcome overrides a conflicting header, while claimable repetition stays ongoing', () => {
  expect(getGameStatus(['f2f3', 'e7e5', 'g2g4', 'd8h4'], { Result: '1-0' })).toEqual({
    finished: true,
    result: '0-1',
    reason: 'checkmate',
  })

  expect(
    getGameStatus(['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'], { Result: '*' })
  ).toEqual({
    finished: false,
    result: '*',
    reason: null,
  })

  expect(getGameStatus(['e2e4'], { Result: '*' }).finished).toBe(false)
})

test.each([
  ['checkmate', 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3', true],
  ['stalemate', '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', true],
  ['insufficient material', '7k/8/6K1/8/8/8/8/8 b - - 0 1', true],
  ['starting position', DEFAULT_POSITION, false],
  ['claimable fifty-move draw', DEFAULT_POSITION.replace('0 1', '100 1'), false],
] as const)('classifies %s for the completed group', (_name, fen, completed) => {
  expect(isCompletedGame(fen, [])).toBe(completed)
})
