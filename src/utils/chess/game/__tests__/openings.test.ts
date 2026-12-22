import matchOpeningPrefixes from '@/utils/chess/game/openings'

it('matches the entire actual UCI prefix, not just a recent move or a transposed position', () => {
  expect(matchOpeningPrefixes(['e2e4'])[0]).toEqual({ eco: 'B00', name: "King's Pawn Game" })
  expect(matchOpeningPrefixes(['a2a3', 'a7a6', 'e2e4']).slice(1)).toEqual([null, null])
  expect(matchOpeningPrefixes(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5']).at(-1)).toEqual({
    eco: 'C60',
    name: 'Ruy Lopez',
  })
})

it('does not name a later opening from an earlier unnamed prefix', () => {
  const references = matchOpeningPrefixes(['g1h3', 'd7d5', 'g2g3', 'e7e5', 'f2f4'])

  expect(references[0]).toEqual({ eco: 'A00', name: 'Amar Opening' })
  expect(references[1]).toEqual({ eco: null, name: null })
  expect(references[4]).toEqual({ eco: 'A00', name: 'Amar Opening: Paris Gambit' })
})

it('includes named losing lines as reference facts, not proof of move quality', () => {
  expect(matchOpeningPrefixes(['f2f3', 'e7e5', 'g2g4', 'd8h4']).at(-1)?.name).toBe(
    "Barnes Opening: Fool's Mate"
  )
})
