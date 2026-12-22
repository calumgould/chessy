import { Chess } from 'chess.js'

import type { EngineScore } from '@/types/analysis'
import type { GameReview } from '@/types/games'
import { playUci } from '@/utils/chess/board/position'
import matchOpeningPrefixes from '@/utils/chess/game/openings'
import {
  expectedPoints,
  gradePointLoss,
  hasGreatAlternativeGap,
  hasMissedMaterialOpportunity,
  hasSupportedSacrifice,
} from '@/utils/chess/review/moveGrading'
import {
  deriveMoveReview,
  deriveMoveReviews,
  deriveValidatedMoveReviewSteps,
  deriveValidatedMoveReviews,
} from '@/utils/chess/review/moveReview'
import validateGameReview, { validateGameReviewSteps } from '@/utils/chess/review/review'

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
        .find((move) => move.lan !== sourceMoves[ply])!.lan

      return {
        ply,
        bestMove,
        lines: [{ rank: 1, depth: 8, pv: [bestMove], score: scores[ply] ?? cp(0) }],
      }
    }),
  }
}

it.each([
  [0, 'excellent'],
  [0.019999, 'excellent'],
  [0.02, 'good'],
  [0.049999, 'good'],
  [0.05, 'inaccuracy'],
  [0.099999, 'inaccuracy'],
  [0.1, 'mistake'],
  [0.199999, 'mistake'],
  [0.2, 'blunder'],
] as const)('uses v3 outcome-loss boundary %f', (loss, grade) => {
  expect(gradePointLoss(loss)).toBe(grade)
})

it.each(['white', 'black'] as const)('normalizes v3 ordinary grades for %s', (side) => {
  for (const [loss, grade, symbol] of [
    [0, 'excellent', null],
    [20, 'excellent', null],
    [30, 'good', null],
    [60, 'inaccuracy', '?!'],
    [120, 'mistake', '?'],
    [250, 'blunder', '??'],
  ] as const) {
    const moves = side === 'white' ? ['a2a3', 'a7a6', 'h2h3'] : ['a2a3', 'a7a6']
    const scores = moves.map(() => cp(0))

    scores.push(cp(loss))

    const result = deriveMoveReviews(evidence(moves, scores)).at(-1)!

    expect(result).toMatchObject({ lossCp: loss, grade, symbol, side })
    expect(result.explanation).toContain(`Eval loss vs best: ${(loss / 100).toFixed(2)}`)
  }
})

it.each(['white', 'black'] as const)(
  'prefers exact same-depth Stockfish candidates for %s without rewriting the next score',
  (side) => {
    const moves = side === 'white' ? ['a2a3', 'a7a6', 'h2h3'] : ['a2a3', 'a7a6', 'h2h3', 'h7h6']
    const scores = moves.map(() => cp(0))

    scores[moves.length - 1] = cp(100)
    scores.push(cp(500))

    const review = evidence(moves, scores)
    const position = review.positions[moves.length - 1]

    position.lines.push({
      rank: 2,
      depth: position.lines[0].depth,
      pv: [moves.at(-1)!],
      score: cp(80),
    })

    const original = JSON.stringify(review)
    const result = deriveMoveReviews(review).at(-1)!

    expect(result).toMatchObject({ side, grade: 'excellent', lossCp: 20, afterScore: cp(-500) })
    expect(result.description).toContain('same position')
    expect(JSON.stringify(review)).toBe(original)
  }
)

it.each(['missing', 'bounded', 'different-depth'] as const)(
  'uses normalized next-position evidence when the played candidate is %s',
  (kind) => {
    const review = evidence(['a2a3', 'a7a6', 'h2h3'], [cp(0), cp(0), cp(100), cp(500)])
    const position = review.positions[2]

    if (kind !== 'missing') {
      position.lines.push({
        rank: 2,
        depth: position.lines[0].depth + (kind === 'different-depth' ? 1 : 0),
        pv: ['h2h3'],
        score: kind === 'bounded' ? cp(80, 'lower') : cp(80),
      })
    }

    expect(deriveMoveReviews(review).at(-1)).toMatchObject({ grade: 'blunder', lossCp: 600 })
  }
)

it('keeps uncertainty guards when the next-position score is bounded', () => {
  const review = evidence(['a2a3', 'a7a6', 'h2h3'], [cp(0), cp(0), cp(100), cp(500, 'lower')])

  review.positions[2].lines.push({ rank: 2, depth: 8, pv: ['h2h3'], score: cp(80) })
  expect(deriveMoveReviews(review).at(-1)).toMatchObject({ grade: 'unavailable', lossCp: null })
})

it('uses a nonlinear fixed estimate, not raw cp loss or a player rating', () => {
  expect(expectedPoints(0)).toBe(0.5)
  expect(expectedPoints(100)).toBeCloseTo(0.591027, 5)
  expect(expectedPoints(-100)).toBeCloseTo(1 - expectedPoints(100))

  const results = [0, 1000, -1000].map((before) =>
    deriveMoveReviews(evidence(['a2a3', 'a7a6'], [cp(0), cp(before), cp(200 - before)])).at(-1)
  )

  expect(results[0]).toMatchObject({ grade: 'mistake', lossCp: 200 })
  expect(results[1]).toMatchObject({ grade: 'good', lossCp: 200 })
  expect(results[2]).toMatchObject({ grade: 'excellent', lossCp: 200 })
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

it.each(['lower', 'upper'] as const)('does not grade %s bound comparisons', (bound) => {
  const result = deriveMoveReviews(evidence(['e2e4'], [cp(30), cp(250, bound)]))[0]

  expect(result).toMatchObject({ grade: 'unavailable', symbol: null, lossCp: null })
  expect(result.afterScore?.bound).toBe(bound === 'lower' ? 'upper' : 'lower')
  expect(deriveMoveReviews(evidence(['e2e4'], [cp(30, bound), cp(250)]))[0].grade).toBe(
    'unavailable'
  )
})

it.each(['lower', 'upper'] as const)(
  'leaves a first-choice match ungraded for %s-bound evidence',
  (bound) => {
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
  expect(result.description).toBe('')
  expect(result.explanation).toContain('Engine’s first choice.')
})

it('keeps immediate observed facts without repeating the Best badge', () => {
  const review = evidence(['e2e4', 'd7d5', 'e4d5'], [cp(0), cp(0), mate(4), mate(-3)])

  review.positions[2].bestMove = 'e4d5'
  review.positions[2].lines[0].pv = ['e4d5']

  const result = deriveMoveReviews(review)[2]

  expect(result.grade).toBe('best')
  expect(result.description).toBe('exd5: White captures Black’s pawn on d5.')
  expect(result.explanation).toContain('Engine’s first choice.')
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

  expect(result).toMatchObject({ playedSan: 'Qh4#', grade: 'best', lossCp: null })
  expect(result.explanation).toContain('Gives checkmate')
  expect(result.description).toContain('Gives checkmate')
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

  const moves = chess.history({ verbose: true }).map((move) => move.lan)
  const scores = Array.from({ length: moves.length + 1 }, () => cp(250))
  const review = evidence(moves, scores)
  const before = review.positions[moves.length - 1]

  before.bestMove = moves.at(-1)!
  before.lines[0].pv = [moves.at(-1)!]

  const result = deriveMoveReviews(review).at(-1)!

  expect(result).toMatchObject({ grade: 'blunder', lossCp: 250, afterScore: null })
  expect(result.explanation).toContain('Draw by stalemate')
  review.positions[moves.length - 1].lines[0].score = mate(2)
  expect(deriveMoveReviews(review).at(-1)).toMatchObject({ grade: 'unavailable', lossCp: null })
  expect(deriveMoveReviews(review).at(-1)?.description).toContain('Draw by stalemate')
  review.positions[moves.length - 1].lines[0].score = cp(250, 'lower')
  expect(deriveMoveReviews(review).at(-1)).toMatchObject({ grade: 'unavailable', lossCp: null })
  expect(deriveMoveReviews(review).at(-1)?.description).toContain('Draw by stalemate')
})

it('keeps feedback to the comparison and immediate facts, not the full engine line', () => {
  const review = evidence(['e2e4', 'd7d5'], [cp(0), cp(100), cp(0)])

  review.positions[2].bestMove = 'e4d5'
  review.positions[2].lines[0].pv = ['e4d5', 'd8d5']

  const result = deriveMoveReviews(review)[1]

  expect(result.explanation).toBe(
    `Eval loss vs best: 1.00. Outcome-estimate drop: 9.1 points. Preferred: ${result.preferredSan}. exd5: White captures Black’s pawn on d5.`
  )

  expect(result.description).toBe(
    'Compared with the engine’s first choice. exd5: White captures Black’s pawn on d5.'
  )

  expect(result.playedContinuation.san).toEqual(['d5', 'exd5', 'Qxd5'])
})

it('owns validated evidence and preserves public rejection of changed input', () => {
  const input = evidence(['e2e4'], [cp(0), cp(0)])
  const before = JSON.stringify(input)
  const validated = validateGameReview(input)
  const expected = deriveMoveReviews(input)

  expect(deriveValidatedMoveReviews(validated)).toEqual(expected)
  expect(JSON.stringify(input)).toBe(before)
  expect(validated).toEqual(input)
  input.positions[0].lines[0].pv.push('a1a8')
  expect(() => deriveMoveReviews(input)).toThrow()
  expect(deriveValidatedMoveReviews(validated)).toEqual(expected)
})

it('uses Book only for a sound exact reference prefix, without changing cached evidence', () => {
  const review = evidence(['g1h3', 'd7d5'], [cp(0), cp(0), cp(0)])
  const snapshot = JSON.stringify(review)
  const results = deriveMoveReviews(review)

  expect(results[0]).toMatchObject({ grade: 'book' })
  expect(results[0].description).toBe('Amar Opening.')
  expect(results[0].explanation).toContain('Amar Opening.')
  expect(results[0].explanation).not.toContain('Reference line')
  expect(results[1]).toMatchObject({ grade: 'book' })
  expect(results[1].description).toBe('Book opening move.')
  expect(JSON.stringify(review)).toBe(snapshot)

  expect(deriveMoveReviews(evidence(['e2e4'], [cp(0), cp(300)]))[0].grade).toBe('blunder')
  expect(deriveMoveReviews(evidence(['e2e4'], [cp(-200), cp(200)]))[0].grade).toBe('excellent')
  expect(deriveMoveReviews(evidence(['e2e4'], [cp(0), cp(0, 'lower')]))[0].grade).toBe(
    'unavailable'
  )

  const mateReview = evidence(['f2f3', 'e7e5', 'g2g4', 'd8h4'], [cp(0), cp(0), cp(0), mate(1)])
  const grades = deriveMoveReviews(mateReview).map((move) => move.grade)

  expect(grades[2]).toBe('unavailable')
  expect(grades[3]).toBe('best')
})

it('trusts the same-root first choice for finite scores but preserves mate conflicts', () => {
  const review = evidence(['e2e4'], [cp(0), cp(500)])

  review.positions[0].bestMove = 'e2e4'
  review.positions[0].lines[0].pv = ['e2e4']

  expect(deriveMoveReviews(review)[0]).toMatchObject({ grade: 'best', lossCp: null })
  review.positions[1].lines[0].score = mate(2)
  expect(deriveMoveReviews(review)[0]).toMatchObject({ grade: 'unavailable', lossCp: null })
})

it('requires a real exact same-depth second candidate for Great', () => {
  const review = evidence(['a2a3', 'a7a6', 'h2h3'], [cp(0), cp(0), cp(150), cp(-150)])
  const position = review.positions[2]

  position.bestMove = 'h2h3'
  position.lines = [
    { rank: 1, depth: 10, pv: ['h2h3'], score: cp(150) },
    { rank: 2, depth: 10, pv: ['e2e4'], score: cp(-100) },
  ]

  expect(deriveMoveReviews(review)[2]).toMatchObject({ grade: 'great', symbol: '!' })

  const forced = new Chess('7k/8/5K2/6Q1/8/8/8/8 b - - 0 1')

  expect(forced.moves()).toHaveLength(1)
  expect(hasGreatAlternativeGap(position, forced.moves().length)).toBe(false)

  position.lines[1].depth = 9
  expect(deriveMoveReviews(review)[2].grade).toBe('best')
  position.lines[1].depth = 10
  position.lines[1].score = cp(-100, 'upper')
  expect(deriveMoveReviews(review)[2].grade).toBe('best')
  position.lines[1].score = mate(-3)
  expect(deriveMoveReviews(review)[2].grade).toBe('best')
  position.lines[1].score = cp(100)
  expect(deriveMoveReviews(review)[2].grade).toBe('best')
  position.lines.pop()
  expect(deriveMoveReviews(review)[2].grade).toBe('best')
})

const sacrificeReview = () => {
  const review = evidence(
    ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'c4f7'],
    Array.from({ length: 6 }, () => cp(0))
  )

  review.positions[4].bestMove = 'c4f7'
  review.positions[4].lines[0].pv = ['c4f7', 'e8f7', 'g1f3', 'g8f6']
  review.positions[5].bestMove = 'e8f7'
  review.positions[5].lines[0].pv = ['e8f7', 'g1f3', 'g8f6']

  return review
}

it('supports Brilliant only with exact non-losing scores and a legally accepted material sacrifice', () => {
  const review = sacrificeReview()

  expect(deriveMoveReviews(review)[4]).toMatchObject({ grade: 'brilliant', symbol: '!!' })

  for (const value of [-500, 500]) {
    review.positions[4].lines[0].score = cp(value)
    review.positions[5].lines[0].score = cp(-value)
    expect(deriveMoveReviews(review)[4].grade).toBe('best')
  }

  review.positions[4].lines[0].score = cp(0)
  review.positions[5].lines[0].score = cp(10)
  expect(deriveMoveReviews(review)[4].grade).toBe('best')
  review.positions[5].lines[0].score = cp(0, 'lower')
  expect(deriveMoveReviews(review)[4].grade).toBe('best')
  review.positions[5].lines[0].score = cp(0)
  review.positions[5].lines[0].pv = ['e8f7']
  expect(deriveMoveReviews(review)[4].grade).toBe('best')

  review.positions[4].lines[0].pv = ['c4f7', 'e8e7', 'g1f3', 'g8f6']
  review.positions[5].bestMove = 'e8e7'
  review.positions[5].lines[0].pv = ['e8e7', 'g1f3', 'g8f6']
  expect(deriveMoveReviews(review)[4].grade).toBe('best')
})

it('does not mistake an equal trade, pawn move, promotion or forced move for a sacrifice', () => {
  const review = evidence(
    ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5c6'],
    Array.from({ length: 8 }, () => cp(0))
  )

  review.positions[6].bestMove = 'b5c6'
  review.positions[6].lines[0].pv = ['b5c6', 'd7c6', 'd2d4', 'g8f6']
  review.positions[7].bestMove = 'd7c6'
  review.positions[7].lines[0].pv = ['d7c6', 'd2d4', 'g8f6']

  expect(deriveMoveReviews(review)[6].grade).not.toBe('brilliant')

  const chess = new Chess()
  const pawn = playUci(chess, 'e2e4')
  const promotion = playUci(new Chess('7k/P7/8/8/8/8/8/7K w - - 0 1'), 'a7a8q')
  const sacrifice = sacrificeReview()
  const board = new Chess()

  for (const uci of sacrifice.sourceMoves.slice(0, 4)) {
    playUci(board, uci)
  }

  const line = sacrifice.positions[4].lines[0].pv.map((uci) => playUci(board, uci))

  expect(hasSupportedSacrifice(pawn, line, line.slice(1), 20)).toBe(false)
  expect(hasSupportedSacrifice(promotion, line, line.slice(1), 3)).toBe(false)
  expect(hasSupportedSacrifice(line[0], line, line.slice(1), 1)).toBe(false)
})

it('uses Miss for a supported material opportunity, not for every bad move', () => {
  const moves = ['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'a7a6', 'a2a3']
  const review = evidence(moves, [cp(0), cp(0), cp(0), cp(0), cp(0), cp(0), cp(300), cp(100)])
  const position = review.positions[6]

  position.bestMove = 'c3d5'
  position.lines[0].pv = ['c3d5', 'g8f6', 'd2d4']

  expect(deriveMoveReviews(review)[6]).toMatchObject({
    grade: 'miss',
    symbol: '×',
    preferredSan: 'Nxd5',
  })

  expect(deriveMoveReviews(review)[6].description).toContain('legal preferred line gains material')

  position.lines[0].pv = ['c3d5']
  expect(deriveMoveReviews(review)[6].grade).toBe('blunder')
  position.bestMove = 'd2d4'
  position.lines[0].pv = ['d2d4', 'g8f6', 'g1f3']
  expect(deriveMoveReviews(review)[6].grade).toBe('blunder')

  const chess = new Chess()

  chess.loadPgn('1. e4 d5 2. exd5 Qxd5 3. Nc3')

  expect(
    hasMissedMaterialOpportunity(
      chess.history({ verbose: true }).slice(2),
      chess.history({ verbose: true })[0]
    )
  ).toBe(false)
})

it('rejects incomplete evidence rather than displaying fabricated grades', () => {
  const review = evidence(['e2e4'], [cp(0), cp(0)])

  review.positions[1].lines = []
  review.positions[1].bestMove = null
  expect(() => deriveMoveReviews(review)).toThrow('no engine evidence')
})

it('keeps incremental evidence validation and cached primary continuations equal to independent replay', () => {
  const source = ['g1f3', 'g8f6', 'f3g1', 'f6g8']
  const value = evidence(source, [])
  const validation = validateGameReviewSteps(value)
  let validated = validation.next()
  let yields = 0

  while (!validated.done) {
    yields++
    validated = validation.next()
  }

  expect(yields).toBeGreaterThan(source.length)
  expect(validated.value).toEqual(validateGameReview(value))
  const grading = deriveValidatedMoveReviewSteps(validated.value)
  let graded = grading.next()

  while (!graded.done) {
    graded = grading.next()
  }

  const chess = new Chess()
  const openings = matchOpeningPrefixes(source)
  const independent = source.map((uci, index) => {
    const before = new Chess(chess.fen())
    const played = playUci(chess, uci)

    return deriveMoveReview(
      { before, after: chess, played },
      value.positions[index],
      value.positions[index + 1],
      index + 1,
      openings[index]
    )
  })

  expect(graded.value).toEqual(independent)

  value.positions.at(-1)!.lines[0].pv.push('e2e5')
  const corrupted = validateGameReviewSteps(value)

  expect(() => {
    let step = corrupted.next()

    while (!step.done) {
      step = corrupted.next()
    }
  }).toThrow('Illegal move')
  expect(() => validateGameReview(value)).toThrow('Illegal move')
})
