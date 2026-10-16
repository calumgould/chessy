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
