import type { EngineScore } from '@/types/analysis'
import {
  formatEvalLoss,
  formatScore,
  formatWhiteScore,
  isConfirmedFirstChoice,
} from '@/utils/chess/analysis/formatScore'

it('keeps root-side signs and bounds for either side, including losing mate', () => {
  expect(formatScore({ unit: 'cp', value: 123, bound: 'lower' }, 'black')).toBe(
    '≥ +1.23 · Black POV'
  )

  expect(formatScore({ unit: 'cp', value: -25, bound: 'upper' }, 'white')).toBe(
    '≤ -0.25 · White POV'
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

  expect(formatScore({ unit: 'cp', value: 0, bound: 'exact' }, 'white')).toBe('0.00 · White POV')

  expect(formatScore({ unit: 'cp', value: 123, bound: 'lower' })).toBe('≥ +1.23')
  expect(formatScore({ unit: 'mate', value: -3, bound: 'upper' })).toBe('Mate -3 (upper bound)')
})

it.each<[EngineScore, string]>([
  [{ unit: 'cp', value: 123, bound: 'exact' }, '+1.23'],
  [{ unit: 'cp', value: -25, bound: 'lower' }, '≥ -0.25'],
  [{ unit: 'cp', value: 25, bound: 'upper' }, '≤ +0.25'],
  [{ unit: 'mate', value: 3, bound: 'exact' }, 'Mate +3'],
  [{ unit: 'mate', value: -3, bound: 'exact' }, 'Mate -3'],
  [{ unit: 'mate', value: 3, bound: 'lower' }, 'Mate +3 (lower bound)'],
  [{ unit: 'mate', value: -3, bound: 'upper' }, 'Mate -3 (upper bound)'],
  [{ unit: 'cp', value: 0, bound: 'exact' }, '0.00'],
])('keeps a White-root evaluation unchanged: %j', (score, expected) => {
  const original = { ...score }

  expect(formatWhiteScore(Object.freeze(score), 'white')).toBe(expected)
  expect(score).toEqual(original)
})

it.each<[EngineScore, string]>([
  [{ unit: 'cp', value: 123, bound: 'exact' }, '-1.23'],
  [{ unit: 'cp', value: -123, bound: 'exact' }, '+1.23'],
  [{ unit: 'cp', value: 25, bound: 'lower' }, '≤ -0.25'],
  [{ unit: 'cp', value: -25, bound: 'upper' }, '≥ +0.25'],
  [{ unit: 'mate', value: 3, bound: 'exact' }, 'Mate -3'],
  [{ unit: 'mate', value: -3, bound: 'exact' }, 'Mate +3'],
  [{ unit: 'mate', value: 3, bound: 'lower' }, 'Mate -3 (upper bound)'],
  [{ unit: 'mate', value: -3, bound: 'lower' }, 'Mate +3 (upper bound)'],
  [{ unit: 'mate', value: 3, bound: 'upper' }, 'Mate -3 (lower bound)'],
  [{ unit: 'mate', value: -3, bound: 'upper' }, 'Mate +3 (lower bound)'],
  [{ unit: 'cp', value: 0, bound: 'exact' }, '0.00'],
  [{ unit: 'cp', value: -0, bound: 'lower' }, '≤ 0.00'],
  [{ unit: 'mate', value: 0, bound: 'exact' }, 'Mate 0'],
])(
  'converts a Black-root evaluation to White without changing its source: %j',
  (score, expected) => {
    const original = { ...score }

    expect(formatWhiteScore(Object.freeze(score), 'black')).toBe(expected)
    expect(score).toEqual(original)
  }
)

it.each(['best', 'great', 'brilliant', 'book'] as const)(
  'recognizes supported first-choice grade %s only with matching move identity',
  (grade) => {
    expect(isConfirmedFirstChoice(grade, 'e2e4', 'e2e4')).toBe(true)
    expect(isConfirmedFirstChoice(grade, '', '')).toBe(false)
    expect(isConfirmedFirstChoice(grade, 'e2e4', 'd2d4')).toBe(false)
  }
)

it('does not treat unavailable grades or uncertain identities as a first choice', () => {
  expect(isConfirmedFirstChoice('unavailable', 'e2e4', 'e2e4')).toBe(false)
  expect(isConfirmedFirstChoice('excellent', undefined, undefined)).toBe(false)
})

it('formats mover-relative loss on the same decimal scale without a sign or unit suffix', () => {
  expect(formatEvalLoss(651)).toBe('Eval loss vs best: 6.51')
  expect(formatEvalLoss(0)).toBe('Eval loss vs best: 0.00')
})
