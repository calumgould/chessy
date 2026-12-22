import { clampPly, getMoveSide, getSideToMove } from '@/utils/chess/history/ply'

it.each([
  [-1, 4, 0],
  [0, 4, 0],
  [2, 4, 2],
  [4, 4, 4],
  [5, 4, 4],
  [-1, 0, 0],
  [0, 0, 0],
  [1, 0, 0],
])('clamps ply %i to the timeline ending at %i', (ply, lastPly, expected) => {
  expect(clampPly(ply, lastPly)).toBe(expected)
})

it.each([
  [0, null, 'white'],
  [1, 'white', 'black'],
  [2, 'black', 'white'],
  [3, 'white', 'black'],
  [4, 'black', 'white'],
] as const)('distinguishes the mover and side to move at ply %i', (ply, mover, sideToMove) => {
  expect(getMoveSide(ply)).toBe(mover)
  expect(getSideToMove(ply)).toBe(sideToMove)
})
