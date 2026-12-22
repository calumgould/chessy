import formatFigurineSan from '@/utils/chess/history/formatFigurineSan'

it.each([
  [0, 'Start', 'Start'],
  [1, 'e4', '♟\uFE0Ee4'],
  [2, 'exd5', '♙\uFE0Eexd5'],
  [3, 'Nbd2', '♞bd2'],
  [4, 'R1e7+', '♖1e7+'],
  [5, 'Qxf7#', '♛xf7#'],
  [6, 'O-O', '♔O-O'],
  [7, 'O-O-O+', '♚O-O-O+'],
  [8, 'e1=Q+', '♙\uFE0Ee1=♕+'],
  [9, 'axb8=N#', '♟\uFE0Eaxb8=♞#'],
] as const)('formats the moving piece at ply %i in %s', (ply, san, expected) => {
  expect(formatFigurineSan(ply, san)).toBe(expected)
})
