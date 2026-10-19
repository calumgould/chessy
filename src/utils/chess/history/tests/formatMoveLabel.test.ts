import { formatMoveLabel, getMoveNumber } from '@/utils/chess/history/formatMoveLabel'

it.each([
  [0, 'Start', 'Start', 'Start'],
  [1, 'e4', '1. e4', '1. e4'],
  [2, 'e5', 'e5', '1… e5'],
  [3, 'Nf3', '2. Nf3', '2. Nf3'],
  [4, 'Nc6', 'Nc6', '2… Nc6'],
  [19, 'O-O', '10. O-O', '10. O-O'],
  [80, 'e1=Q+', 'e1=Q+', '40… e1=Q+'],
] as const)('formats ply %i for history and standalone feedback', (ply, san, history, feedback) => {
  expect(formatMoveLabel(ply, san)).toBe(history)
  expect(formatMoveLabel(ply, san, { numberBlackMoves: true })).toBe(feedback)
})

it.each([
  [0, 0],
  [1, 1],
  [2, 1],
  [3, 2],
  [4, 2],
])('maps %i half-moves to move number %i', (ply, expected) => {
  expect(getMoveNumber(ply)).toBe(expected)
})
