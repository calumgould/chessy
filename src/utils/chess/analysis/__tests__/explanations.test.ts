import { Chess } from 'chess.js'

import type { AnalysisResult } from '@/types/analysis'
import type { BoardRecord } from '@/types/boards'
import { describeWhiteScore, explainAnalysis } from '@/utils/chess/analysis/explanations'
import { formatWhiteScore } from '@/utils/chess/analysis/formatScore'
import { positionKey, replayMoves } from '@/utils/chess/board/position'
import { expectedPoints, gradePointLoss } from '@/utils/chess/review/moveGrading'

type EngineLine = AnalysisResult['lines'][number]

const fixture = (moves: string[] = []) => {
  const board: BoardRecord = {
    id: 'one',
    name: 'Board',
    moves,
    cursor: moves.length,
    orientation: 'white',
    createdAt: 1,
    updatedAt: 1,
  }
  const root = replayMoves(moves)
  const legal = root.moves({ verbose: true }).map((move) => move.lan)
  const analysis: AnalysisResult = {
    boardId: board.id,
    positionKey: positionKey(board),
    requestId: 'request',
    bestMove: legal[0],
    complete: true,
    lines: legal.map((uci, index) => ({
      rank: index + 1,
      depth: 12,
      pv: [uci],
      score: { unit: 'cp', bound: 'exact', value: 0 },
    })),
  }

  return { board, analysis, turn: root.turn() === 'w' ? ('white' as const) : ('black' as const) }
}

const explain = ({ board, analysis }: ReturnType<typeof fixture>) =>
  explainAnalysis(board, analysis, { requestId: 'request' })

it.each([{ moves: [] }, { moves: ['e2e4'] }])(
  'keeps top three and picks one extra per grade in grade order from root POV: %j',
  ({ moves }) => {
    const value = fixture(moves)
    const scores = [0, -500, -200, -500, -200, -80, -30, -10, -5]

    value.analysis.lines = value.analysis.lines.slice(0, scores.length).map((line, index) => ({
      ...line,
      score: { ...line.score, value: scores[index] },
    }))

    value.analysis.lines.reverse()

    const explanation = explain(value)!

    expect(explanation.lines.map((line) => line.rank)).toEqual([1, 2, 3])
    expect(explanation.lines.map((line) => line.lossCp)).toEqual([0, 500, 200])
    expect(explanation.gradedMoves.map((line) => [line.grade, line.rank, line.lossCp])).toEqual([
      ['excellent', 8, 10],
      ['good', 7, 30],
      ['inaccuracy', 6, 80],
      ['mistake', 5, 200],
      ['blunder', 4, 500],
    ])

    expect(
      explanation.gradedMoves.every(
        (line) => !explanation.lines.some((top) => top.uci === line.uci)
      )
    ).toBe(true)

    for (const line of explanation.gradedMoves) {
      expect(line.grade).toBe(
        gradePointLoss(Math.max(0, expectedPoints(0) - expectedPoints(line.score.value)))
      )
    }

    const blunder = explanation.gradedMoves[4]

    expect(formatWhiteScore(blunder.score, value.turn)).toBe(
      value.turn === 'white' ? '-5.00' : '+5.00'
    )
  }
)

it.each([0.019999, 0.02, 0.049999, 0.05, 0.099999, 0.1, 0.199999, 0.2])(
  'uses shared point-loss thresholds at %s',
  (loss) => {
    const value = fixture()
    const cp = Math.log((0.5 - loss) / (0.5 + loss)) / 0.00368208

    value.analysis.lines = value.analysis.lines.slice(0, 4)
    value.analysis.lines[3].score.value = cp

    const expected = gradePointLoss(expectedPoints(0) - expectedPoints(cp))

    expect(explain(value)?.gradedMoves.map((line) => line.grade)).toEqual([expected])
  }
)

it.each([
  { score: { unit: 'mate', bound: 'exact', value: -1 } },
  { score: { unit: 'cp', bound: 'lower', value: -100 } },
  { score: { unit: 'cp', bound: 'upper', value: -100 } },
  { score: { unit: 'cp', bound: 'exact', value: 1 } },
  { depth: 0 },
  { depth: 11 },
] satisfies Partial<EngineLine>[])('omits unsupported extra evidence: %j', (change) => {
  const value = fixture()

  value.analysis.lines = value.analysis.lines.slice(0, 4)
  Object.assign(value.analysis.lines[3], change)
  expect(explain(value)?.gradedMoves).toEqual([])
  expect(explain(value)?.lines).toHaveLength(3)
})

it.each([
  { score: { unit: 'mate', bound: 'exact', value: 1 } },
  { score: { unit: 'cp', bound: 'lower', value: 0 } },
  { score: { unit: 'cp', bound: 'upper', value: 0 } },
  { depth: 0 },
] satisfies Partial<EngineLine>[])(
  'omits all grades when the best is unsupported: %j',
  (change) => {
    const value = fixture()

    Object.assign(value.analysis.lines[0], change)
    expect(explain(value)?.gradedMoves).toEqual([])
    expect(explain(value)?.lines[0]).toMatchObject(change)
  }
)

it('omits missing grades and has no extras when only top three exist', () => {
  const value = fixture()

  expect(explain(value)?.gradedMoves.map((line) => [line.grade, line.rank])).toEqual([
    ['excellent', 4],
  ])

  value.analysis.lines = value.analysis.lines.slice(0, 3)
  expect(explain(value)?.gradedMoves).toEqual([])
})

it('validates all extra PVs before selecting even an unselected example', () => {
  const value = fixture()

  expect(explain(value)?.gradedMoves).toHaveLength(1)

  const extra = value.analysis.lines[5]
  const continuation = new Chess()

  continuation.move(extra.pv[0])
  extra.pv.push(continuation.moves({ verbose: true })[0].lan, 'a1a8')
  expect(explain(value)).toBeNull()
})

it.each([
  'gap',
  'duplicate rank',
  'duplicate move',
  'rank zero',
  'rank over cap',
  'wrong best',
  'wrong request',
])('rejects invalid expanded evidence: %s', (kind) => {
  const value = fixture()
  const extra = value.analysis.lines[4]

  if (kind === 'gap') {
    value.analysis.lines.splice(3, 1)
  }

  if (kind === 'duplicate rank') {
    extra.rank = 4
  }

  if (kind === 'duplicate move') {
    extra.pv = value.analysis.lines[3].pv
  }

  if (kind === 'rank zero') {
    extra.rank = 0
  }

  if (kind === 'rank over cap') {
    extra.rank = 257
  }

  if (kind === 'wrong best') {
    value.analysis.bestMove = extra.pv[0]
  }

  if (kind === 'wrong request') {
    value.analysis.requestId = 'stale'
  }

  expect(explain(value)).toBeNull()
})

it.each([
  { score: { unit: 'mate', bound: 'exact', value: -1 } },
  { score: { unit: 'cp', bound: 'lower', value: -100 } },
  { score: { unit: 'cp', bound: 'exact', value: 1 } },
  { depth: 0 },
  { depth: 11 },
] satisfies Partial<EngineLine>[])(
  'omits top-candidate loss without comparable evidence: %j',
  (change) => {
    const value = fixture()

    Object.assign(value.analysis.lines[1], change)
    expect(explain(value)?.lines[1].lossCp).toBeUndefined()
  }
)

it('describes White-POV advantages without changing mate or bound meaning', () => {
  expect(describeWhiteScore({ unit: 'cp', value: 100, bound: 'exact' }, 'black')).toBe(
    'Black has the advantage with best play.'
  )
  expect(describeWhiteScore({ unit: 'cp', value: -100, bound: 'exact' }, 'black')).toBe(
    'White has the advantage with best play.'
  )
  expect(describeWhiteScore({ unit: 'cp', value: -0, bound: 'exact' }, 'black')).toBe(
    'The position is even.'
  )
  expect(describeWhiteScore({ unit: 'mate', value: -3, bound: 'exact' }, 'black')).toBe(
    'Stockfish finds that White can force mate in 3 moves.'
  )
  const bound = describeWhiteScore({ unit: 'mate', value: 3, bound: 'lower' }, 'black')

  expect(bound).toContain('possible mate in 3 moves for Black')
  expect(bound).toContain('not confirmed')
  expect(bound).not.toContain('can force')
})
