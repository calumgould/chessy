import { Chess, DEFAULT_POSITION } from 'chess.js'

import { replayMoves } from '@/utils/chess/board/position'
import {
  getGameStatus,
  isGameCompleted,
  isReviewPositionTerminal,
  isTerminalDraw,
  legalGameStatus,
} from '@/utils/chess/board/status'

test.each(['1-0', '0-1', '1/2-1/2'] as const)(
  'declared result %s finishes without claiming mate',
  (result) => {
    expect(getGameStatus(['e2e4'], { result })).toEqual({
      finished: true,
      result,
      reason: 'declared',
    })
  }
)

test('resignation still rejects illegal saved history', () => {
  expect(() => getGameStatus(['e2e5'], undefined, 'white')).toThrow()
})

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
  const chess = new Chess(fen)

  expect(legalGameStatus(chess).finished).toBe(completed)
  expect(isReviewPositionTerminal(chess)).toBe(completed)
  expect(isTerminalDraw(chess)).toBe(completed && !chess.isCheckmate())
})

test('completion uses the full saved line without status and honors supplied status', () => {
  const board = { moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], cursor: 0 }

  expect(isGameCompleted(board)).toBe(true)
  expect(isGameCompleted({ ...board, completed: false })).toBe(false)
  expect(isGameCompleted({ gameStatus: getGameStatus(board.moves), completed: false })).toBe(false)
  expect(isGameCompleted({ moves: ['e2e4'] })).toBe(false)
  expect(isGameCompleted({ ...board, gameStatus: getGameStatus([]) })).toBe(false)

  const gameStatus = getGameStatus(['e2e4'], { Result: '1-0' })

  expect(isGameCompleted({ gameStatus })).toBe(true)
  expect(isReviewPositionTerminal(replayMoves(['e2e4']))).toBe(false)
})

test('claimable repetition does not end review or count as a terminal draw', () => {
  const chess = replayMoves(['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'])

  expect(chess.isThreefoldRepetition()).toBe(true)
  expect(isReviewPositionTerminal(chess)).toBe(false)
  expect(isTerminalDraw(chess)).toBe(false)
})
