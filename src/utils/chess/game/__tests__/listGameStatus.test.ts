import { Chess, DEFAULT_POSITION } from 'chess.js'

import { replayMoves } from '@/utils/chess/board/position'
import { getGameStatus, legalGameStatus } from '@/utils/chess/board/status'
import { getGameResultDescription } from '@/utils/chess/game/gameResultDescription'
import listGameStatus from '@/utils/chess/game/listGameStatus'

test.each([
  ['1-0', 'White wins'],
  ['0-1', 'Black wins'],
  ['1/2-1/2', 'Draw'],
] as const)('shows declared %s without inferring a cause from the preview', (result, label) => {
  expect(listGameStatus(getGameStatus(['e2e4'], { Result: result }), DEFAULT_POSITION)).toEqual({
    label,
    detail: 'Declared result',
    inCheck: false,
    turn: null,
  })
})

test('keeps the saved checkmate outcome when the preview is rewound', () => {
  const status = getGameStatus(['f2f3', 'e7e5', 'g2g4', 'd8h4'])

  expect(listGameStatus(status, DEFAULT_POSITION)).toEqual({
    label: 'Black wins',
    detail: 'Checkmate',
    inCheck: false,
    turn: null,
  })
})

test.each([
  ['stalemate', '7k/5Q2/6K1/8/8/8/8/8 b - - 0 1', 'Stalemate'],
  ['insufficient material', '7k/8/6K1/8/8/8/8/8 b - - 0 1', 'Insufficient material'],
] as const)('labels a saved %s as a draw', (_reason, fen, detail) => {
  expect(listGameStatus(legalGameStatus(new Chess(fen)), DEFAULT_POSITION)).toEqual({
    label: 'Draw',
    detail,
    inCheck: false,
    turn: null,
  })
})

test.each([
  [[], 'White to move', false, 'white'],
  [['e2e4'], 'Black to move', false, 'black'],
  [['e2e4', 'f7f6', 'd1h5'], 'Black to move', true, 'black'],
  [['e2e4', 'e7e5', 'f2f4', 'd8h4'], 'White to move', true, 'white'],
] as const)(
  'uses visible turn/check state without adding check to label: %s',
  (moves, label, inCheck, turn) => {
    const fen = replayMoves(moves).fen()

    expect(listGameStatus(getGameStatus([]), fen)).toEqual({ label, detail: null, inCheck, turn })
  }
)

test.each([
  ['white', 'Black wins', 'White resigned.'],
  ['black', 'White wins', 'Black resigned.'],
] as const)('labels %s resignation with the winner and losing side', (side, label, description) => {
  const status = getGameStatus(['e2e4'], undefined, side)

  expect(listGameStatus(status, DEFAULT_POSITION)).toEqual({
    label,
    detail: 'Resignation',
    inCheck: false,
    turn: null,
  })

  expect(getGameResultDescription(status)).toBe(description)
  expect(
    listGameStatus(status, DEFAULT_POSITION, { whitePlayer: 'Alice', blackPlayer: 'Bob' }).label
  ).toBe(side === 'white' ? 'Bob (Black) wins' : 'Alice (White) wins')
})
