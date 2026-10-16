import { DEFAULT_POSITION } from 'chess.js'

import { isCompletedGame } from '@/utils/chess/status'

test.each([
  ['checkmate', 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3', true],
  ['stalemate', '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', true],
  ['insufficient material', '7k/8/6K1/8/8/8/8/8 b - - 0 1', true],
  ['starting position', DEFAULT_POSITION, false],
  ['claimable fifty-move draw', DEFAULT_POSITION.replace('0 1', '100 1'), false],
] as const)('classifies %s for the completed group', (_name, fen, completed) => {
  expect(isCompletedGame(fen, [])).toBe(completed)
})
