import { Chess } from 'chess.js'

import runGameReview from '@/services/gameReview'
import { replayMoves } from '@/utils/chess/board/position'
import { deriveValidatedMoveReviews } from '@/utils/chess/review/moveReview'
import type { StockfishResult } from '@modules/chessy-stockfish/src/ChessyStockfish.types'
import Stockfish from '@modules/chessy-stockfish/src/ChessyStockfishModule'

jest.mock('@modules/chessy-stockfish/src/ChessyStockfishModule', () => ({
  __esModule: true,
  default: { prepare: jest.fn(), analyze: jest.fn(), cancel: jest.fn() },
}))

const native = jest.mocked(Stockfish)
const input = { boardId: 'one', sourceMoves: ['e2e4', 'e7e5'], profile: 'quick' as const }
const answer = (requestId: string, moves: string[]): StockfishResult => {
  const chess = replayMoves(moves)
  const first = chess.moves({ verbose: true })[0].lan

  return {
    requestId,
    rootFen: chess.fen(),
    bestMove: first,
    lines: [
      {
        rank: 1,
        depth: 8,
        nodes: 25000,
        pv: [first],
        score: { unit: 'cp', value: 10, bound: 'exact' },
      },
    ],
  }
}

beforeEach(() => {
  jest.resetAllMocks()
  native.analyze.mockImplementation(async ({ requestId, moves }) => answer(requestId, moves))
})

it('reviews every full-history prefix sequentially with unique review IDs and fixed budgets', async () => {
  const progress = jest.fn()
  const result = await runGameReview(input, new AbortController().signal, progress)

  expect(native.analyze.mock.calls.map(([request]) => request.moves)).toEqual([
    [],
    ['e2e4'],
    ['e2e4', 'e7e5'],
  ])

  expect(native.analyze.mock.calls.every(([request]) => request.nodes === 25000)).toBe(true)
  expect(native.analyze.mock.calls.every(([request]) => request.multiPV === 3)).toBe(true)
  expect(result).toMatchObject({
    engineVersion: expect.stringContaining('Stockfish 19'),
    sourceMoves: input.sourceMoves,
    nodes: 25000,
  })

  expect(result?.positions).toHaveLength(3)
  expect(progress.mock.calls.map(([value]) => value.completedPositions)).toEqual([0, 1, 2, 3])
  expect(progress.mock.calls.map(([value]) => value.ply)).toEqual([0, 0, 1, 2])
  expect(progress.mock.calls.every(([value]) => value.totalPositions === 3)).toBe(true)
  await runGameReview({ ...input, boardId: 'two' }, new AbortController().signal)

  const ids = native.analyze.mock.calls.map(([request]) => request.requestId)

  expect(ids.every((id) => id.startsWith('review-'))).toBe(true)
  expect(new Set(ids).size).toBe(6)
})

it('waits for each completed prefix before starting the next search', async () => {
  const progress = jest.fn()
  let finish!: (value: StockfishResult) => void

  native.analyze.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve
      })
  )

  const pending = runGameReview(input, new AbortController().signal, progress)

  await Promise.resolve()
  expect(native.analyze).toHaveBeenCalledTimes(1)
  expect(progress).toHaveBeenLastCalledWith({ completedPositions: 0, totalPositions: 3, ply: 0 })
  finish(answer(native.analyze.mock.calls[0][0].requestId, []))
  expect((await pending)?.positions).toHaveLength(3)
  expect(native.analyze).toHaveBeenCalledTimes(3)
  expect(progress).toHaveBeenLastCalledWith({ completedPositions: 3, totalPositions: 3, ply: 2 })
})

it.each([
  ['standard', 100000],
  ['deep', 1000000],
] as const)('keeps the exact %s profile budget at %i nodes', async (profile, nodes) => {
  const result = await runGameReview({ ...input, profile }, new AbortController().signal)

  expect(result).toMatchObject({ profile, nodes })
  expect(native.analyze.mock.calls.every(([request]) => request.nodes === nodes)).toBe(true)
})

it('owns an immutable source even if callers change their input during a run', async () => {
  const mutable = { ...input, sourceMoves: [...input.sourceMoves] }
  const result = await runGameReview(mutable, new AbortController().signal, (progress) => {
    if (progress.completedPositions === 1) {
      mutable.sourceMoves[1] = 'c7c5'
      mutable.boardId = 'other'
    }
  })

  expect(result?.sourceMoves).toEqual(['e2e4', 'e7e5'])
  expect(native.analyze.mock.calls[2][0].moves).toEqual(['e2e4', 'e7e5'])
})

it('cancels the exact native request, ignores late output and starts no later prefix', async () => {
  let finish!: (result: StockfishResult) => void

  native.analyze.mockImplementationOnce(
    () =>
      new Promise((resolve) => {
        finish = resolve
      })
  )

  const controller = new AbortController()
  const pending = runGameReview(input, controller.signal)

  await Promise.resolve()

  const request = native.analyze.mock.calls[0][0]

  controller.abort()
  expect(native.cancel).toHaveBeenCalledWith(request.requestId)
  finish(answer(request.requestId, []))
  expect(await pending).toBeNull()
  expect(native.analyze).toHaveBeenCalledTimes(1)
})

it('stops between requests and before a pre-aborted run', async () => {
  const controller = new AbortController()

  expect(
    await runGameReview(input, controller.signal, (progress) => {
      if (progress.completedPositions === 1) {
        controller.abort()
      }
    })
  ).toBeNull()

  expect(native.analyze).toHaveBeenCalledTimes(1)
  expect(await runGameReview(input, controller.signal)).toBeNull()
  expect(native.analyze).toHaveBeenCalledTimes(1)
})

it.each(['identity', 'best', 'ranks', 'distinct', 'illegal', 'empty', 'null', 'failure'] as const)(
  'rejects %s results without a partial review or escalation',
  async (kind) => {
    native.analyze.mockImplementationOnce(async ({ requestId, moves }) => {
      if (kind === 'failure') {
        throw new Error('native failure')
      }

      if (kind === 'null') {
        return null
      }

      const result = answer(requestId, moves)

      if (kind === 'identity') {
        result.requestId = 'another-request'
      }

      if (kind === 'best') {
        result.bestMove = 'e2e4'
      }

      if (kind === 'ranks') {
        result.lines[0].rank = 2
      }

      if (kind === 'distinct') {
        result.lines.push({ ...result.lines[0], rank: 2 })
      }

      if (kind === 'illegal') {
        result.lines[0].pv.push('e2e4')
      }

      if (kind === 'empty') {
        result.lines = []
      }

      return result
    })

    await expect(runGameReview(input, new AbortController().signal)).rejects.toThrow()
    expect(native.analyze).toHaveBeenCalledTimes(1)
  }
)

it('skips terminal root searches and records complete final checkmate evidence', async () => {
  const result = await runGameReview(
    { ...input, sourceMoves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'] },
    new AbortController().signal
  )

  expect(result?.positions[4]).toEqual({ ply: 4, bestMove: null, lines: [] })
  expect(native.analyze).toHaveBeenCalledTimes(4)
})

it('validates the whole PV before trimming storage to 32 half-moves', async () => {
  const longPv = Array.from({ length: 9 }, () => ['g1f3', 'g8f6', 'f3g1', 'f6g8']).flat()

  native.analyze.mockImplementationOnce(async ({ requestId }) => ({
    ...answer(requestId, []),
    bestMove: longPv[0],
    lines: [
      {
        rank: 1,
        depth: 10,
        nodes: 25000,
        pv: longPv,
        score: { unit: 'cp', value: 0, bound: 'exact' },
      },
    ],
  }))

  const result = await runGameReview(input, new AbortController().signal)

  expect(result?.positions[0].lines[0].pv).toEqual(longPv.slice(0, 32))
  native.analyze.mockImplementationOnce(async ({ requestId }) => ({
    ...answer(requestId, []),
    bestMove: longPv[0],
    lines: [
      {
        rank: 1,
        depth: 10,
        nodes: 25000,
        pv: [...longPv, 'a1a8'],
        score: { unit: 'cp', value: 0, bound: 'exact' },
      },
    ],
  }))

  await expect(runGameReview(input, new AbortController().signal)).rejects.toThrow('No usable')
})

it('bounds legal replay work for a repeated eight-ply source and one-line evidence', async () => {
  const move = jest.spyOn(Chess.prototype, 'move')

  try {
    const review = await runGameReview(
      {
        ...input,
        sourceMoves: ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'],
      },
      new AbortController().signal
    )
    const runnerMoves = move.mock.calls.length

    deriveValidatedMoveReviews(review!)
    expect({ runnerMoves, withGrading: move.mock.calls.length }).toEqual({
      runnerMoves: 78,
      withGrading: 95,
    })
  } finally {
    move.mockRestore()
  }
})

it('rejects invalid full histories before native work', async () => {
  await expect(
    runGameReview({ ...input, sourceMoves: ['e2e5'] }, new AbortController().signal)
  ).rejects.toThrow()

  await expect(
    runGameReview({ ...input, sourceMoves: [] }, new AbortController().signal)
  ).rejects.toThrow()

  expect(native.prepare).not.toHaveBeenCalled()
})

it('rejects expanded live candidates instead of letting them change saved review evidence', async () => {
  native.analyze.mockImplementation(async ({ requestId, moves }) => {
    const result = answer(requestId, moves)
    const legal = replayMoves(moves).moves({ verbose: true })

    result.lines = legal.slice(0, 4).map((move, index) => ({
      ...result.lines[0],
      rank: index + 1,
      pv: [move.lan],
    }))

    return result
  })

  await expect(runGameReview(input, new AbortController().signal)).rejects.toThrow()
  expect(native.analyze).toHaveBeenCalledTimes(1)
})
