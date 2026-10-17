import { analyzePosition } from '@/services/stockfish'
import Stockfish from '@modules/chessy-stockfish/src/ChessyStockfishModule'

jest.mock('@modules/chessy-stockfish/src/ChessyStockfishModule', () => ({
  __esModule: true,
  default: { prepare: jest.fn(), analyze: jest.fn(), cancel: jest.fn() },
}))

const native = jest.mocked(Stockfish)

const identity = { boardId: 'one', positionKey: 'history', requestId: 'unique' }

beforeEach(() => {
  jest.resetAllMocks()
})

it.each([
  ['lowerbound', 'lower'],
  ['upperbound', 'upper'],
  ['exact', 'exact'],
] as const)('maps native %s bounds without changing root-side scores', async (bound, expected) => {
  native.analyze.mockResolvedValue({
    requestId: 'unique',
    bestMove: 'd8h4',
    lines: [
      { rank: 1, pv: ['d8h4'], score: { unit: 'mate', value: 1, bound }, depth: 3, nodes: 1000 },
      { rank: 2, pv: ['b8c6'], score: { unit: 'cp', value: -125, bound }, depth: 3, nodes: 1000 },
      { rank: 3, pv: ['g8f6'], score: { unit: 'mate', value: -2, bound }, depth: 3, nodes: 1000 },
    ],
    rootFen: 'root',
  })

  const result = await analyzePosition(
    identity,
    ['f2f3', 'e7e5', 'g2g4'],
    25000,
    new AbortController().signal
  )

  expect(native.prepare).toHaveBeenCalledTimes(1)
  expect(native.analyze).toHaveBeenCalledWith({
    requestId: 'unique',
    moves: ['f2f3', 'e7e5', 'g2g4'],
    nodes: 25000,
  })

  expect(result).toEqual({
    ...identity,
    bestMove: 'd8h4',
    complete: true,
    lines: [
      {
        rank: 1,
        pv: ['d8h4'],
        score: { unit: 'mate', value: 1, bound: expected },
        depth: 3,
        nodes: 1000,
      },
      {
        rank: 2,
        pv: ['b8c6'],
        score: { unit: 'cp', value: -125, bound: expected },
        depth: 3,
        nodes: 1000,
      },
      {
        rank: 3,
        pv: ['g8f6'],
        score: { unit: 'mate', value: -2, bound: expected },
        depth: 3,
        nodes: 1000,
      },
    ],
  })
})

const rawResult = () => ({
  requestId: 'unique',
  bestMove: 'e2e4',
  rootFen: 'root',
  lines: [
    {
      rank: 1 as const,
      depth: 0,
      nodes: 1000,
      pv: ['e2e4'],
      score: { unit: 'cp' as const, value: 0.5, bound: 'exact' as const },
    },
  ],
})

it('keeps live finite fractional scores and zero depth distinct from persisted review constraints', async () => {
  const value = rawResult()

  value.lines[0].depth = Number.MAX_SAFE_INTEGER + 1
  native.analyze.mockResolvedValue(value)
  expect(await analyzePosition(identity, [], 25000, new AbortController().signal)).toMatchObject({
    lines: [{ depth: Number.MAX_SAFE_INTEGER + 1, score: { value: 0.5 } }],
  })

  native.analyze.mockResolvedValue(rawResult())
  expect(await analyzePosition(identity, [], 25000, new AbortController().signal)).toMatchObject({
    lines: [{ depth: 0, score: { value: 0.5 } }],
  })
})

it.each([
  { lines: null },
  { lines: Array(1) },
  { lines: [{ ...rawResult().lines[0], pv: Array(1) }] },
  { lines: [{ ...rawResult().lines[0], depth: -1 }] },
  { lines: [{ ...rawResult().lines[0], depth: 0.5 }] },
  { lines: [{ ...rawResult().lines[0], score: { unit: 'cp', value: Infinity, bound: 'exact' } }] },
  { lines: [{ ...rawResult().lines[0], score: { unit: 'cp', value: 10, bound: 'unknown' } }] },
  { lines: [{ ...rawResult().lines[0], score: { unit: 'invalid', value: 10, bound: 'exact' } }] },
])(
  'rejects malformed native shape %# instead of mapping it into valid-looking evidence',
  async change => {
    native.analyze.mockResolvedValue({ ...rawResult(), ...change } as ReturnType<typeof rawResult>)
    await expect(
      analyzePosition(identity, [], 25000, new AbortController().signal)
    ).rejects.toThrow()
  }
)

it('keeps request ownership checks separate from native shape validation', async () => {
  native.analyze.mockResolvedValue({ ...rawResult(), requestId: 'other' })
  await expect(analyzePosition(identity, [], 25000, new AbortController().signal)).rejects.toThrow(
    'different request'
  )
})

it('cancels exactly the aborted native ID and rejects its late output', async () => {
  let finish!: (value: null) => void

  native.analyze.mockImplementation(
    () =>
      new Promise(resolve => {
        finish = resolve
      })
  )

  const controller = new AbortController()

  const request = analyzePosition(identity, [], 100000, controller.signal)

  await Promise.resolve()
  controller.abort()
  expect(native.cancel).toHaveBeenCalledWith('unique')
  finish(null)
  expect(await request).toBeNull()
})

it('does not launch analysis if aborted while preparing and propagates preparation errors', async () => {
  let prepared!: () => void

  native.prepare.mockImplementationOnce(
    () =>
      new Promise(resolve => {
        prepared = () =>
          resolve({
            version: '19',
            networkSHA256: 'hash',
            networkBytes: 1,
            networkPath: 'path',
            threads: 1,
            hashMiB: 64,
          })
      })
  )

  const controller = new AbortController()

  const request = analyzePosition(identity, [], 100000, controller.signal)

  controller.abort()
  prepared()
  expect(await request).toBeNull()
  expect(native.analyze).not.toHaveBeenCalled()
  native.prepare.mockRejectedValueOnce(new Error('missing network'))
  await expect(analyzePosition(identity, [], 100000, new AbortController().signal)).rejects.toThrow(
    'missing network'
  )
})
