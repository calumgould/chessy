import { Chess } from 'chess.js'

import type { EngineScore } from '@/types/analysis'
import type { GameReview } from '@/types/games'
import { deriveMoveReviews, deriveValidatedMoveReviews } from '@/utils/chess/moveReview'
import { playUci } from '@/utils/chess/position'
import { validateGameReview } from '@/utils/chess/review'

const cp = (value: number, bound: EngineScore['bound'] = 'exact'): EngineScore => ({
  unit: 'cp',
  value,
  bound,
})
const mate = (value: number): EngineScore => ({ unit: 'mate', value, bound: 'exact' })

const evidence = (sourceMoves: string[], scores: EngineScore[]): GameReview => {
  const chess = new Chess()

  return {
    version: 1,
    engineVersion: 'Stockfish 19',
    profile: 'quick',
    nodes: 25000,
    sourceMoves,
    createdAt: 1,
    positions: Array.from({ length: sourceMoves.length + 1 }, (_, ply) => {
      if (ply) {
        playUci(chess, sourceMoves[ply - 1])
      }

      if (chess.moves().length === 0 || chess.isInsufficientMaterial()) {
        return { ply, bestMove: null, lines: [] }
      }

      const bestMove = chess
        .moves({ verbose: true })
        .find(move => move.lan !== sourceMoves[ply])!.lan

      return {
        ply,
        bestMove,
        lines: [{ rank: 1, depth: 8, pv: [bestMove], score: scores[ply] ?? cp(0) }],
      }
    }),
  }
}

it.each([
  [0, 'good', null],
  [49, 'good', null],
  [50, 'inaccuracy', '?!'],
  [99, 'inaccuracy', '?!'],
  [100, 'mistake', '?'],
  [199, 'mistake', '?'],
  [200, 'blunder', '??'],
  [500, 'blunder', '??'],
] as const)('uses v1 thresholds for %i cp loss', (loss, grade, symbol) => {
  const [result] = deriveMoveReviews(evidence(['e2e4'], [cp(30), cp(loss - 30)]))

  expect(result).toMatchObject({ lossCp: loss, grade, symbol, side: 'white', playedSan: 'e4' })
  expect(result.explanation).toContain(`Evaluation drop: ${loss} cp`)
  expect(result.description).toBe('Compared with the engine’s first choice.')
})

it('negates post-move scores for Black too and clamps bounded-search noise', () => {
  const results = deriveMoveReviews(evidence(['e2e4', 'e7e5'], [cp(0), cp(80), cp(30)]))

  expect(results[1]).toMatchObject({
    side: 'black',
    lossCp: 110,
    grade: 'mistake',
    beforeScore: cp(80),
    afterScore: cp(-30),
  })

  expect(deriveMoveReviews(evidence(['e2e4'], [cp(10), cp(-40)]))[0].lossCp).toBe(0)
})

it.each(['lower', 'upper'] as const)('does not grade %s bound comparisons', bound => {
  const result = deriveMoveReviews(evidence(['e2e4'], [cp(30), cp(250, bound)]))[0]

  expect(result).toMatchObject({ grade: 'unavailable', symbol: null, lossCp: null })
  expect(result.afterScore?.bound).toBe(bound === 'lower' ? 'upper' : 'lower')
  expect(deriveMoveReviews(evidence(['e2e4'], [cp(30, bound), cp(250)]))[0].grade).toBe(
    'unavailable'
  )
})

it.each(['lower', 'upper'] as const)(
  'leaves a first-choice match ungraded for %s-bound evidence',
  bound => {
    const review = evidence(['e2e4'], [cp(30, bound), cp(250)])

    review.positions[0].bestMove = 'e2e4'
    review.positions[0].lines[0].pv = ['e2e4']

    expect(deriveMoveReviews(review)[0]).toMatchObject({
      grade: 'unavailable',
      symbol: null,
      lossCp: null,
    })
  }
)

it('labels an exact best-move match without inventing a numeric loss', () => {
  const review = evidence(['e2e4'], [mate(4), mate(-3)])

  review.positions[0].bestMove = 'e2e4'
  review.positions[0].lines[0].pv = ['e2e4', 'e7e5']

  const result = deriveMoveReviews(review)[0]

  expect(result).toMatchObject({ grade: 'best', lossCp: null, symbol: null, preferredSan: 'e4' })
  expect(result.bestContinuation).toMatchObject({ uci: ['e2e4', 'e7e5'], san: ['e4', 'e5'] })
  expect(result.playedContinuation.uci[0]).toBe('e2e4')
})

it.each([
  [mate(3), mate(-2), 'Keeps a forced mate'],
  [mate(3), cp(20), 'Earlier search found mate; later search did not'],
  [cp(20), mate(2), 'Allows forced mate'],
  [mate(-3), mate(2), 'Still faces forced mate'],
  [cp(20), mate(-2), 'Finds a forced mate'],
  [mate(0), cp(20), 'No comparable score'],
])('keeps mate evidence separate from cp: %j / %j', (before, after, reason) => {
  const result = deriveMoveReviews(evidence(['e2e4'], [before, after]))[0]

  expect(result).toMatchObject({ grade: 'unavailable', lossCp: null })
  expect(result.explanation).toContain(reason)
  expect(result.description).toContain(reason)
})

it('uses terminal checkmate facts even without a post-move engine line', () => {
  const review = evidence(['f2f3', 'e7e5', 'g2g4', 'd8h4'], [cp(0), cp(0), cp(0), mate(1)])
  const result = deriveMoveReviews(review)[3]

  expect(result).toMatchObject({ playedSan: 'Qh4#', grade: 'unavailable', lossCp: null })
  expect(result.explanation).toContain('Gives checkmate')
  expect(result.afterScore).toBeNull()
})

it('describes legal capture and promotion facts without a strategic guess', () => {
  const review = evidence(
    ['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2', 'b7a8q'],
    Array.from({ length: 10 }, () => cp(0))
  )
  const results = deriveMoveReviews(review)
  const result = results[8]

  expect(result.playedSan).toBe('bxa8=Q')
  expect(result.explanation).toContain('bxa8=Q: White captures Black’s rook on a8')
  expect(results[7].explanation).toContain('hxg2: Black captures White’s pawn on g2')
  expect(result.explanation).toContain('bxa8=Q promotes to Q')
  expect(result.description).toContain('bxa8=Q promotes to Q')
  expect(result.description).toContain('White captures Black’s rook on a8')
})

it('names the captured pawn’s actual square for en passant', () => {
  const review = evidence(
    ['e2e4', 'a7a6', 'e4e5', 'd7d5', 'e5d6'],
    Array.from({ length: 6 }, () => cp(0))
  )

  expect(deriveMoveReviews(review)[4].explanation).toContain(
    'exd6: White captures Black’s pawn on d5 en passant'
  )
})

it('does not stop or call a claimable repetition a terminal draw', () => {
  const review = evidence(
    ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'],
    Array.from({ length: 9 }, () => cp(0))
  )
  const result = deriveMoveReviews(review)[7]

  expect(result.explanation).not.toContain('draw by')
  expect(result.afterScore).toEqual(cp(-0))
})

it('compares a terminal stalemate with zero without treating mate as cp', () => {
  const chess = new Chess()

  chess.loadPgn(
    '1. e3 a5 2. Qh5 Ra6 3. Qxa5 h5 4. Qxc7 Rah6 5. h4 f6 6. Qxd7+ Kf7 7. Qxb7 Qd3 8. Qxb8 Qh7 9. Qxc8 Kg6 10. Qe6'
  )

  const moves = chess.history({ verbose: true }).map(move => move.lan)
  const scores = Array.from({ length: moves.length + 1 }, () => cp(250))
  const review = evidence(moves, scores)
  const result = deriveMoveReviews(review).at(-1)!

  expect(result).toMatchObject({ grade: 'blunder', lossCp: 250, afterScore: null })
  expect(result.explanation).toContain('Draw by stalemate')
  review.positions[moves.length - 1].lines[0].score = mate(2)
  expect(deriveMoveReviews(review).at(-1)).toMatchObject({ grade: 'unavailable', lossCp: null })
})

it('keeps feedback to the comparison and immediate facts, not the full engine line', () => {
  const review = evidence(['e2e4', 'd7d5'], [cp(0), cp(100), cp(0)])

  review.positions[2].bestMove = 'e4d5'
  review.positions[2].lines[0].pv = ['e4d5', 'd8d5']

  const result = deriveMoveReviews(review)[1]

  expect(result.explanation).toBe(
    `Evaluation drop: 100 cp. Preferred: ${result.preferredSan}. exd5: White captures Black’s pawn on d5.`
  )

  expect(result.description).toBe(
    'Compared with the engine’s first choice. exd5: White captures Black’s pawn on d5.'
  )

  expect(result.playedContinuation.san).toEqual(['d5', 'exd5', 'Qxd5'])
})

it('owns frozen validated evidence and preserves public rejection of changed input', () => {
  const input = evidence(['e2e4'], [cp(0), cp(0)])
  const before = JSON.stringify(input)
  const validated = validateGameReview(input)
  const expected = deriveMoveReviews(input)

  expect(deriveValidatedMoveReviews(validated)).toEqual(expected)
  expect(JSON.stringify(input)).toBe(before)
  expect(validated).toEqual(input)
  expect(Object.isFrozen(validated)).toBe(true)
  expect(Object.isFrozen(validated.sourceMoves)).toBe(true)
  expect(Object.isFrozen(validated.positions)).toBe(true)
  expect(Object.isFrozen(validated.positions[0])).toBe(true)
  expect(Object.isFrozen(validated.positions[0].lines)).toBe(true)
  expect(Object.isFrozen(validated.positions[0].lines[0])).toBe(true)
  expect(Object.isFrozen(validated.positions[0].lines[0].pv)).toBe(true)
  expect(Object.isFrozen(validated.positions[0].lines[0].score)).toBe(true)
  expect(() => validated.positions[0].lines[0].pv.push('a1a8')).toThrow()
  input.positions[0].lines[0].pv.push('a1a8')
  expect(() => deriveMoveReviews(input)).toThrow()
  expect(deriveValidatedMoveReviews(validated)).toEqual(expected)
})

it('rejects incomplete evidence rather than displaying fabricated grades', () => {
  const review = evidence(['e2e4'], [cp(0), cp(0)])

  review.positions[1].lines = []
  review.positions[1].bestMove = null
  expect(() => deriveMoveReviews(review)).toThrow('no engine evidence')
})
