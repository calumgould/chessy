import { getGameResultLabel } from '@/utils/chess/game/gameResultDescription'

const players = { whitePlayer: 'Calum', blackPlayer: 'Dean' }

test.each([
  ['1-0', players, 'Calum (White) wins'],
  ['0-1', players, 'Dean (Black) wins'],
  ['1-0', { whitePlayer: null, blackPlayer: 'Dean' }, 'White wins'],
  ['0-1', { whitePlayer: 'Calum', blackPlayer: null }, 'Black wins'],
  ['1-0', undefined, 'White wins'],
  ['0-1', undefined, 'Black wins'],
  ['1/2-1/2', players, 'Draw'],
  ['1/2-1/2', undefined, 'Draw'],
  ['*', players, 'Unfinished'],
] as const)('labels %s with optional player names', (result, names, expected) => {
  expect(getGameResultLabel(result, names)).toBe(expected)
})
