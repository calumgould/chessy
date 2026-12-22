import type { AnalysisResult, AnalysisState, EngineScore } from '@/types/analysis'
import type { GameReview } from '@/types/games'
import deriveLastMoveReview from '@/utils/chess/analysis/lastMoveReview'
import { playUci, positionKey, replayMoves } from '@/utils/chess/board/position'
import { deriveMoveReviews } from '@/utils/chess/review/moveReview'

const cp = (value: number, bound: EngineScore['bound'] = 'exact'): EngineScore => ({
  unit: 'cp',
  value,
  bound,
})
const line = (uci: string, value: number, rank = 1, depth = 8) => ({
  rank,
  depth,
  pv: [uci],
  score: cp(value),
})
const boardFor = (moves: string[]) => ({ id: 'live', moves, cursor: moves.length })
const snapshot = (
  moves: string[],
  lines: AnalysisResult['lines'],
  requestId = `request-${moves.length}`
): AnalysisState => {
  const identity = { boardId: 'live', positionKey: positionKey(boardFor(moves)), requestId }

  return {
    status: 'ready',
    identity,
    error: null,
    analysis: { ...identity, lines, bestMove: lines[0].pv[0], complete: true },
  }
}

it.each(['white', 'black'] as const)(
  'finds the actual %s move beyond the primary and grade examples, with live fractional scores and zero depth',
  (side) => {
    const moves = ['a2a3', 'a7a6', 'h2h3', ...(side === 'black' ? ['h7h6'] : [])]
    const previous = moves.slice(0, -1)
    const actual = moves.at(-1)!
    const legal = replayMoves(previous)
      .moves({ verbose: true })
      .map((move) => move.lan)
    const candidates = [...legal.filter((uci) => uci !== actual), actual].map((uci, index) =>
      line(uci, uci === actual ? 80.25 : 100.5, index + 1, 0)
    )
    const afterMove = replayMoves(moves).moves({ verbose: true })[0].lan
    const result = deriveLastMoveReview(
      boardFor(moves),
      snapshot(previous, candidates),
      snapshot(moves, [line(afterMove, 500)])
    )

    expect(candidates.length).toBeGreaterThan(3)
    expect(result).toMatchObject({ side, grade: 'excellent', lossCp: 20.25, afterScore: cp(-500) })
    expect(result?.description).toContain('same position')
  }
)

it.each(['missing', 'different-depth', 'bounded'] as const)(
  'falls back to the adjacent position when the played candidate is %s',
  (kind) => {
    const moves = ['a2a3', 'a7a6', 'h2h3']
    const candidate = line('h2h3', 80, 2, kind === 'different-depth' ? 7 : 8)

    if (kind === 'bounded') {
      candidate.score.bound = 'upper'
    }

    const result = deriveLastMoveReview(
      boardFor(moves),
      snapshot(moves.slice(0, -1), [line('e2e4', 100), ...(kind === 'missing' ? [] : [candidate])]),
      snapshot(moves, [line('h7h6', 500)])
    )

    expect(result).toMatchObject({ grade: 'blunder', lossCp: 600 })
    expect(result?.description).toContain('engine’s first choice')
  }
)

it.each(['lower', 'upper'] as const)(
  'reverses Black post-move %s bounds without inventing a loss',
  (bound) => {
    const moves = ['a2a3', 'a7a6']
    const after = snapshot(moves, [line('h2h3', 50)])

    after.analysis!.lines[0].score.bound = bound

    expect(
      deriveLastMoveReview(boardFor(moves), snapshot(['a2a3'], [line('h7h6', 100)]), after)
    ).toMatchObject({
      side: 'black',
      grade: 'unavailable',
      lossCp: null,
      afterScore: cp(-50, bound === 'lower' ? 'upper' : 'lower'),
    })
  }
)

it.each(['board', 'history', 'request', 'incomplete', 'illegal', 'best-move'] as const)(
  'rejects %s-mismatched adjacent evidence',
  (kind) => {
    const moves = ['e2e4']
    const before = snapshot([], [line('e2e4', 20)])
    const after = snapshot(moves, [line('e7e5', -20)])

    if (kind === 'board') {
      before.identity!.boardId = 'other'
    }

    if (kind === 'history') {
      after.identity!.positionKey = positionKey(boardFor(['d2d4']))
    }

    if (kind === 'request') {
      before.analysis!.requestId = 'late'
    }

    if (kind === 'incomplete') {
      before.analysis!.complete = false
    }

    if (kind === 'illegal') {
      before.analysis!.lines[0].pv.push('a1a8')
    }

    if (kind === 'best-move') {
      after.analysis!.bestMove = 'c7c5'
    }

    expect(deriveLastMoveReview(boardFor(moves), before, after)).toBeNull()
  }
)

const reviewFixture = (moves: string[]): GameReview => {
  const chess = replayMoves([])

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

      const uci = chess.moves({ verbose: true }).find((move) => move.lan !== moves[ply])!.lan

      return { ply, bestMove: uci, lines: [{ ...line(uci, 0), rank: 1 as const }] }
    }),
  }
}

it.each(['book', 'great', 'brilliant', 'miss', 'best', 'unavailable'] as const)(
  'uses the full-review %s rules for live adjacent evidence',
  (grade) => {
    const moves =
      grade === 'brilliant'
        ? ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'c4f7']
        : grade === 'miss'
          ? ['e2e4', 'd7d5', 'e4d5', 'd8d5', 'b1c3', 'a7a6', 'a2a3']
          : grade === 'great'
            ? ['a2a3', 'a7a6', 'h2h3']
            : ['g1h3']
    const review = reviewFixture(moves)
    const before = review.positions[moves.length - 1]
    const after = review.positions[moves.length]

    if (grade === 'great') {
      before.bestMove = 'h2h3'
      before.lines = [
        { ...line('h2h3', 150), rank: 1 },
        { ...line('e2e4', -100), rank: 2 },
      ]

      after.lines[0].score = cp(-150)
    } else if (grade === 'brilliant') {
      before.bestMove = 'c4f7'
      before.lines[0].pv = ['c4f7', 'e8f7', 'g1f3', 'g8f6']
      after.bestMove = 'e8f7'
      after.lines[0].pv = ['e8f7', 'g1f3', 'g8f6']
    } else if (grade === 'miss') {
      before.bestMove = 'c3d5'
      before.lines[0] = { ...line('c3d5', 300), rank: 1, pv: ['c3d5', 'g8f6', 'd2d4'] }
      after.lines[0].score = cp(100)
    } else if (grade === 'best' || grade === 'unavailable') {
      before.bestMove = moves.at(-1)!
      before.lines[0].pv = [before.bestMove]
      before.lines[0].score = { unit: 'mate', value: 4, bound: 'exact' }
      after.lines[0].score = grade === 'best' ? { unit: 'mate', value: -3, bound: 'exact' } : cp(20)
    }

    const original = JSON.stringify(review)
    const result = deriveLastMoveReview(
      boardFor(moves),
      snapshot(moves.slice(0, -1), before.lines),
      snapshot(moves, after.lines)
    )

    expect(result?.grade).toBe(grade)
    expect(result).toEqual(deriveMoveReviews(review).at(-1))

    if (grade === 'best' || grade === 'unavailable') {
      expect(result?.lossCp).toBeNull()
    }

    expect(JSON.stringify(review)).toBe(original)
  }
)
