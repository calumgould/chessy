import type { EngineScore } from '@/types/analysis'
import { formatScore, formatWhiteScore } from '@/utils/chess/analysis/formatScore'

it('keeps root-side signs and bounds for either side, including losing mate', () => {
  expect(formatScore({ unit: 'cp', value: 123, bound: 'lower' }, 'black')).toBe(
    '≥ +1.23 pawns · Black POV'
  )

  expect(formatScore({ unit: 'cp', value: -25, bound: 'upper' }, 'white')).toBe(
    '≤ -0.25 pawns · White POV'
  )

  expect(formatScore({ unit: 'mate', value: -3, bound: 'exact' }, 'black')).toBe(
    'Mate -3 · Black POV'
  )

  expect(formatScore({ unit: 'mate', value: 3, bound: 'lower' }, 'white')).toBe(
    'Mate +3 (lower bound) · White POV'
  )

  expect(formatScore({ unit: 'mate', value: -3, bound: 'lower' }, 'black')).toBe(
    'Mate -3 (lower bound) · Black POV'
  )

  expect(formatScore({ unit: 'mate', value: 3, bound: 'upper' }, 'black')).toBe(
    'Mate +3 (upper bound) · Black POV'
  )

  expect(formatScore({ unit: 'mate', value: -3, bound: 'upper' }, 'white')).toBe(
    'Mate -3 (upper bound) · White POV'
  )

  expect(formatScore({ unit: 'cp', value: 0, bound: 'exact' }, 'white')).toBe(
    '0.00 pawns · White POV'
  )

  expect(formatScore({ unit: 'cp', value: 123, bound: 'lower' })).toBe('≥ +1.23 pawns')
  expect(formatScore({ unit: 'mate', value: -3, bound: 'upper' })).toBe('Mate -3 (upper bound)')
})

it.each<[EngineScore, string]>([
  [{ unit: 'cp', value: 123, bound: 'exact' }, '+1.23 pawns'],
  [{ unit: 'cp', value: -25, bound: 'lower' }, '≥ -0.25 pawns'],
  [{ unit: 'cp', value: 25, bound: 'upper' }, '≤ +0.25 pawns'],
  [{ unit: 'mate', value: 3, bound: 'exact' }, 'Mate +3'],
  [{ unit: 'mate', value: -3, bound: 'exact' }, 'Mate -3'],
  [{ unit: 'mate', value: 3, bound: 'lower' }, 'Mate +3 (lower bound)'],
  [{ unit: 'mate', value: -3, bound: 'upper' }, 'Mate -3 (upper bound)'],
  [{ unit: 'cp', value: 0, bound: 'exact' }, '0.00 pawns'],
])('keeps a White-root evaluation unchanged: %j', (score, expected) => {
  const original = { ...score }

  expect(formatWhiteScore(Object.freeze(score), 'white')).toBe(expected)
  expect(score).toEqual(original)
})

it.each<[EngineScore, string]>([
  [{ unit: 'cp', value: 123, bound: 'exact' }, '-1.23 pawns'],
  [{ unit: 'cp', value: -123, bound: 'exact' }, '+1.23 pawns'],
  [{ unit: 'cp', value: 25, bound: 'lower' }, '≤ -0.25 pawns'],
  [{ unit: 'cp', value: -25, bound: 'upper' }, '≥ +0.25 pawns'],
  [{ unit: 'mate', value: 3, bound: 'exact' }, 'Mate -3'],
  [{ unit: 'mate', value: -3, bound: 'exact' }, 'Mate +3'],
  [{ unit: 'mate', value: 3, bound: 'lower' }, 'Mate -3 (upper bound)'],
  [{ unit: 'mate', value: -3, bound: 'lower' }, 'Mate +3 (upper bound)'],
  [{ unit: 'mate', value: 3, bound: 'upper' }, 'Mate -3 (lower bound)'],
  [{ unit: 'mate', value: -3, bound: 'upper' }, 'Mate +3 (lower bound)'],
  [{ unit: 'cp', value: 0, bound: 'exact' }, '0.00 pawns'],
  [{ unit: 'cp', value: -0, bound: 'lower' }, '≤ 0.00 pawns'],
  [{ unit: 'mate', value: 0, bound: 'exact' }, 'Mate 0'],
])(
  'converts a Black-root evaluation to White without changing its source: %j',
  (score, expected) => {
    const original = { ...score }

    expect(formatWhiteScore(Object.freeze(score), 'black')).toBe(expected)
    expect(score).toEqual(original)
  }
)
