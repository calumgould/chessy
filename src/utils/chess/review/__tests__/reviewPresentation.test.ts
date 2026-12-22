import { Chess, DEFAULT_POSITION } from 'chess.js'

import type { EngineScore } from '@/types/analysis'
import type { GameReview } from '@/types/games'
import { playUci } from '@/utils/chess/board/position'
import { deriveMoveReviews } from '@/utils/chess/review/moveReview'
import {
  buildMoveOverlay,
  buildReviewFrames,
  buildSourceFrames,
  countReviewGrades,
  prepareReview,
  reviewEvaluation,
  squarePlacement,
} from '@/utils/chess/review/reviewPresentation'

const cp = (value: number, bound: EngineScore['bound'] = 'exact'): EngineScore => ({
  unit: 'cp',
  value,
  bound,
})

const evidence = (pgn: string): GameReview => {
  const source = new Chess()

  source.loadPgn(pgn)

  const moves = source.history({ verbose: true }).map((move) => move.lan)
  const chess = new Chess()

  return {
    version: 1,
    engineVersion: 'Stockfish 19',
    profile: 'quick',
    nodes: 25000,
    sourceMoves: moves,
    createdAt: 1,
    positions: Array.from({ length: moves.length + 1 }, (_, ply) => {
      if (ply) {
        playUci(chess, moves[ply - 1])
      }

      const bestMove = chess.moves({ verbose: true })[0]?.lan ?? null

      return {
        ply,
        bestMove,
        lines: bestMove ? [{ rank: 1, depth: 8, pv: [bestMove], score: cp(100) }] : [],
      }
    }),
  }
}

it('normalizes source positions to White and reverses bound direction for Black', () => {
  expect(reviewEvaluation(cp(250), 0)).toEqual({
    label: '+2.50',
    description: 'White has the advantage with best play.',
    whiteShare: 0.625,
    whiteCp: 250,
  })

  expect(reviewEvaluation(cp(250), 1)).toEqual({
    label: '-2.50',
    description: 'Black has the advantage with best play.',
    whiteShare: 0.375,
    whiteCp: -250,
  })

  expect(reviewEvaluation(cp(250, 'lower'), 1)).toEqual({
    label: '≤ -2.50',
    description:
      'The evaluation is at most -2.50 from White’s side; the exact advantage is uncertain.',
    whiteShare: 0.375,
    whiteCp: null,
  })

  expect(reviewEvaluation(cp(250, 'upper'), 1).label).toContain('≥ -2.50')
})

it('clamps the linear visual scale without changing the score label', () => {
  expect(reviewEvaluation(cp(2000), 0)).toEqual({
    label: '+20.00',
    description: 'White has the advantage with best play.',
    whiteShare: 1,
    whiteCp: 2000,
  })

  expect(reviewEvaluation(cp(2000), 1)).toMatchObject({ whiteShare: 0, whiteCp: -2000 })
  expect(reviewEvaluation(cp(0), 1)).toMatchObject({ whiteShare: 0.5, whiteCp: -0 })
})

it.each<[number, EngineScore['bound'], number, string, number]>([
  [39, 'lower', 0, '≥ +0.39', 0.5195],
  [39, 'upper', 0, '≤ +0.39', 0.5195],
  [39, 'lower', 1, '≤ -0.39', 0.4805],
  [39, 'upper', 1, '≥ -0.39', 0.4805],
  [-39, 'upper', 1, '≥ +0.39', 0.5195],
  [0, 'lower', 0, '≥ 0.00', 0.5],
])(
  'keeps an approximate bar for cp %i with %s bound at ply %i',
  (value, bound, ply, label, whiteShare) => {
    const evaluation = reviewEvaluation(cp(value, bound), ply)

    expect(evaluation).toMatchObject({ label, whiteCp: null })
    expect(evaluation.whiteShare).toBeCloseTo(whiteShare)
  }
)

it('keeps mate separate from cp and refuses a visual estimate for uncertain mate evidence', () => {
  expect(reviewEvaluation({ unit: 'mate', value: 3, bound: 'exact' }, 1)).toEqual({
    label: 'M-3',
    description: 'Stockfish finds that Black can force mate in 3 moves.',
    whiteShare: 0,
    whiteCp: null,
  })

  expect(reviewEvaluation({ unit: 'mate', value: -2, bound: 'exact' }, 1).whiteShare).toBe(1)
  expect(reviewEvaluation({ unit: 'mate', value: 0, bound: 'exact' }, 1).whiteShare).toBeNull()
  expect(reviewEvaluation({ unit: 'mate', value: 3, bound: 'lower' }, 0).whiteShare).toBeNull()
  expect(reviewEvaluation(undefined, 0)).toEqual({
    label: '—',
    description: 'No evaluation available.',
    whiteShare: null,
    whiteCp: null,
  })
})

it.each<EngineScore>([
  cp(250, 'lower'),
  cp(250, 'upper'),
  { unit: 'mate', value: 3, bound: 'exact' },
  { unit: 'mate', value: 0, bound: 'exact' },
  { unit: 'mate', value: -3, bound: 'upper' },
])('never supplies a numeric counter target for uncertain or mate scores: %j', (score) => {
  expect(reviewEvaluation(score, 0).whiteCp).toBeNull()
  expect(reviewEvaluation(score, 1).whiteCp).toBeNull()
})

it.each(['white-wins', 'black-wins', 'draw'] as const)(
  'does not reuse a cp score as the counter target for terminal %s',
  (terminal) => {
    expect(reviewEvaluation(cp(250), 0, terminal).whiteCp).toBeNull()
  }
)

it.each<[number, number, EngineScore['bound'], string]>([
  [3, 0, 'exact', 'M3'],
  [-3, 0, 'exact', 'M-3'],
  [3, 1, 'exact', 'M-3'],
  [-3, 1, 'exact', 'M3'],
  [0, 0, 'exact', 'M0'],
  [3, 0, 'lower', 'M3 (lower bound)'],
  [3, 1, 'lower', 'M-3 (upper bound)'],
])('uses compact mate labels for value %i at ply %i with %s bound', (value, ply, bound, label) => {
  expect(reviewEvaluation({ unit: 'mate', value, bound }, ply).label).toBe(label)
})

it('builds source-only frames and uses legal checkmate rather than a missing terminal score', () => {
  const review = evidence('1. f3 e5 2. g4 Qh4#')
  const frames = buildReviewFrames(review)

  expect(frames).toHaveLength(5)
  expect(frames[0]).toMatchObject({ fen: DEFAULT_POSITION, lastMove: null })
  expect(frames[1].lastMove).toBe('f2f3')
  expect(frames[1].evaluation.whiteShare).toBe(0.45)
  expect(frames[4]).toMatchObject({
    lastMove: 'd8h4',
    evaluation: { label: '0–1', whiteShare: 0 },
  })

  expect(new Chess(frames[4].fen).isCheckmate()).toBe(true)
})

it('shows a legal stalemate as a draw instead of missing evidence', () => {
  const frames = buildReviewFrames(
    evidence(
      '1. e3 a5 2. Qh5 Ra6 3. Qxa5 h5 4. Qxc7 Rah6 5. h4 f6 6. Qxd7+ Kf7 7. Qxb7 Qd3 8. Qxb8 Qh7 9. Qxc8 Kg6 10. Qe6'
    )
  )

  expect(frames.at(-1)?.evaluation).toEqual({
    label: '½–½',
    description: 'The game is drawn.',
    whiteShare: 0.5,
    whiteCp: null,
  })
})

it('keeps the actual post-move source board while deriving the alternative from before the move', () => {
  const review = evidence('1. e4 e5')

  review.positions[0] = {
    ply: 0,
    bestMove: 'd2d4',
    lines: [{ rank: 1, depth: 8, pv: ['d2d4'], score: cp(100) }],
  }

  const before = JSON.stringify(review)
  const prepared = prepareReview(review, deriveMoveReviews(review))
  const actual = new Chess(prepared.frames[1].fen)

  expect(actual.get('e4')).toMatchObject({ type: 'p', color: 'w' })
  expect(actual.get('d4')).toBeUndefined()
  expect(prepared.overlays[1]).toEqual({
    actual: 'e2e4',
    preferred: { uci: 'd2d4', color: 'w', piece: 'p' },
  })

  expect(JSON.stringify(review)).toBe(before)
  expect(prepared.frames.map((frame) => frame.fen)).toEqual(
    buildSourceFrames(review.sourceMoves).map((frame) => frame.fen)
  )
})

it('uses the preferred promoted piece without replacing an actual capture or underpromotion', () => {
  const before = '1r5k/P7/8/8/8/8/8/7K w - - 0 1'
  const actual = new Chess(before)

  playUci(actual, 'a7b8n')

  const fen = actual.fen()

  expect(buildMoveOverlay(before, 'a7b8n', 'a7a8q')).toEqual({
    actual: 'a7b8n',
    preferred: { uci: 'a7a8q', color: 'w', piece: 'q' },
  })

  expect(actual.fen()).toBe(fen)
  expect(actual.get('b8')).toMatchObject({ type: 'n', color: 'w' })
  expect(actual.get('a8')).toBeUndefined()
  expect(squarePlacement('b8', 'white')).toEqual({ left: '12.5%', top: '0%' })
  expect(squarePlacement('b8', 'black')).toEqual({ left: '75%', top: '87.5%' })
})

it('omits the ghost at the start, with missing evidence, or when the played move is best', () => {
  expect(buildMoveOverlay(DEFAULT_POSITION, null, 'e2e4')).toEqual({
    actual: null,
    preferred: null,
  })

  expect(buildMoveOverlay(DEFAULT_POSITION, 'e2e4')).toEqual({ actual: 'e2e4', preferred: null })
  expect(buildMoveOverlay(DEFAULT_POSITION, 'e2e4', 'e2e4')).toEqual({
    actual: 'e2e4',
    preferred: null,
  })

  expect(
    buildMoveOverlay('7k/8/8/8/8/8/p7/7K b - - 0 1', 'a2a1n', 'a2a1q').preferred
  ).toMatchObject({ color: 'b', piece: 'q' })
})

it('counts each side separately, including unavailable grades without calling them good', () => {
  const moves = deriveMoveReviews(evidence('1. e4 e5 2. Nf3 Nc6'))

  moves[0].grade = 'best'
  moves[1].grade = 'blunder'
  moves[2].grade = 'unavailable'
  moves[3].grade = 'inaccuracy'

  expect(countReviewGrades(moves)).toEqual({
    white: {
      brilliant: 0,
      great: 0,
      book: 0,
      best: 1,
      excellent: 0,
      good: 0,
      inaccuracy: 0,
      mistake: 0,
      miss: 0,
      blunder: 0,
      unavailable: 1,
    },
    black: {
      brilliant: 0,
      great: 0,
      book: 0,
      best: 0,
      excellent: 0,
      good: 0,
      inaccuracy: 1,
      mistake: 0,
      miss: 0,
      blunder: 1,
      unavailable: 0,
    },
  })
})
