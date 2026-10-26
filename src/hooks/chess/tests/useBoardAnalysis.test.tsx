import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import useBoardAnalysis from '@/hooks/chess/useBoardAnalysis'
import analyzePosition from '@/services/stockfish'
import type { AnalysisResult, AnalysisState } from '@/types/analysis'
import type { BoardRecord } from '@/types/boards'
import type { AnalysisProfile } from '@/types/settings'
import * as explanations from '@/utils/chess/analysis/explanations'
import { positionKey } from '@/utils/chess/board/position'

let mockFocused = true

jest.mock('@react-navigation/native', () => ({ useIsFocused: () => mockFocused }))
jest.mock('@/services/stockfish', () => ({ __esModule: true, default: jest.fn() }))

const analyze = jest.mocked(analyzePosition)
const board: BoardRecord = {
  id: 'first',
  name: 'First',
  moves: [],
  cursor: 0,
  orientation: 'white',
  createdAt: 1,
  updatedAt: 1,
}

const pending = () => {
  let resolve!: (value: AnalysisResult | null) => void
  let reject!: (error: Error) => void
  const promise = new Promise<AnalysisResult | null>((done, fail) => {
    resolve = done
    reject = fail
  })

  analyze.mockReturnValueOnce(promise)

  return { resolve, reject }
}

const answer = (index: number): AnalysisResult => ({
  ...analyze.mock.calls[index][0],
  complete: true,
  bestMove: 'e2e4',
  lines: [{ rank: 1, depth: 12, pv: ['e2e4'], score: { unit: 'cp', value: 32, bound: 'exact' } }],
})

let changeAppState: (state: AppStateStatus) => void

beforeEach(() => {
  mockFocused = true
  analyze.mockReset()
  analyze.mockImplementation(() => new Promise(() => {}))
  AppState.currentState = 'active'
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    changeAppState = listener

    return { remove: jest.fn() }
  })
})

afterEach(async () => {
  await cleanup()
  jest.restoreAllMocks()
})

test('cancels the exact position, blur, background and unmount requests and resumes with unique IDs', async () => {
  const { rerender, unmount, result } = await renderHook(
    ({ current }: { current: BoardRecord }) => useBoardAnalysis(current, false, 'standard'),
    { initialProps: { current: board } }
  )
  const signal = (index: number) => analyze.mock.calls[index][3]

  await rerender({ current: { ...board, moves: ['e2e4'], cursor: 1 } })
  expect(signal(0).aborted).toBe(true)
  expect(signal(1).aborted).toBe(false)
  mockFocused = false
  await rerender({ current: board })
  expect(signal(1).aborted).toBe(true)
  expect(result.current.snapshot.status).toBe('idle')
  expect(analyze).toHaveBeenCalledTimes(2)
  mockFocused = true
  await rerender({ current: board })
  await act(() => changeAppState('inactive'))
  expect(signal(2).aborted).toBe(true)
  expect(result.current.snapshot.identity).toBeNull()
  await act(() => changeAppState('background'))
  expect(analyze).toHaveBeenCalledTimes(3)
  await act(() => changeAppState('active'))
  expect(signal(3).aborted).toBe(false)
  await unmount()
  expect(signal(3).aborted).toBe(true)

  const remounted = await renderHook(() => useBoardAnalysis(board, false, 'standard'))

  expect(new Set(analyze.mock.calls.map(([identity]) => identity.requestId)).size).toBe(5)
  await remounted.unmount()
})

test('keeps completed analysis visible through inactive, background and focus changes without another search', async () => {
  const finished = pending()
  const rendered: AnalysisState[] = []
  const { result, rerender } = await renderHook(() => {
    const analysis = useBoardAnalysis(board, false, 'standard')

    rendered.push(analysis.snapshot)

    return analysis
  })

  await act(() => finished.resolve(answer(0)))

  const snapshot = result.current.snapshot
  const explanation = result.current.explanation

  expect(snapshot.status).toBe('ready')
  expect(explanation?.bestMove).toBe('e2e4')
  rendered.length = 0

  for (let cycle = 0; cycle < 2; cycle++) {
    for (const state of ['inactive', 'background', 'active'] as const) {
      await act(() => changeAppState(state))
      expect(result.current.snapshot).toBe(snapshot)
      expect(result.current.explanation).toBe(explanation)
    }
  }

  for (const focused of [false, true]) {
    mockFocused = focused
    await rerender({})
    expect(result.current.snapshot).toBe(snapshot)
    expect(result.current.explanation).toBe(explanation)
  }

  expect(rendered.every(current => current === snapshot)).toBe(true)
  expect(analyze).toHaveBeenCalledTimes(1)
})

test('does not replay analysis continuations when local interaction rerenders the board', async () => {
  const explain = jest.spyOn(explanations, 'explainAnalysis')
  const finished = pending()
  const { result, rerender } = await renderHook(() => useBoardAnalysis(board, false, 'standard'))

  await act(() => finished.resolve(answer(0)))

  const explanation = result.current.explanation

  expect(explain).toHaveBeenCalledTimes(1)
  await rerender({})
  await rerender({})
  expect(explain).toHaveBeenCalledTimes(1)
  expect(result.current.explanation).toBe(explanation)
})

test.each(['position', 'cursor', 'board', 'profile', 'retry'] as const)(
  'replaces completed analysis after a %s change while backgrounded',
  async change => {
    const finished = pending()
    const current = { ...board, moves: ['e2e4', 'e7e5'], cursor: 0 }
    const { result, rerender } = await renderHook(
      ({ current, profile }: { current: BoardRecord; profile: AnalysisProfile }) =>
        useBoardAnalysis(current, false, profile),
      { initialProps: { current, profile: 'standard' as AnalysisProfile } }
    )

    await act(() => finished.resolve(answer(0)))
    await act(() => changeAppState('background'))
    await rerender({
      current:
        change === 'position'
          ? { ...current, moves: ['d2d4'], cursor: 1 }
          : change === 'cursor'
            ? { ...current, cursor: 1 }
            : change === 'board'
              ? { ...current, id: 'second' }
              : current,
      profile: change === 'profile' ? 'deep' : 'standard',
    })

    if (change === 'retry') {
      await act(() => result.current.retry())
    }

    expect(analyze).toHaveBeenCalledTimes(1)
    expect(result.current.snapshot.status).toBe('idle')
    expect(result.current.explanation).toBeNull()
    await act(() => changeAppState('active'))
    expect(analyze).toHaveBeenCalledTimes(2)
    expect(result.current.snapshot.status).toBe('analyzing')
    expect(result.current.snapshot.analysis).toBeNull()
    expect(analyze.mock.calls[1][0].requestId).not.toBe(answer(0).requestId)
  }
)

test.each(['empty', 'error'] as const)(
  'retries an %s result after returning to the app',
  async kind => {
    if (kind === 'empty') {
      analyze.mockResolvedValueOnce(null)
    } else {
      analyze.mockRejectedValueOnce(new Error('engine unavailable'))
    }

    const { result } = await renderHook(() => useBoardAnalysis(board, false, 'standard'))

    expect(result.current.snapshot.status).toBe(kind === 'empty' ? 'idle' : 'error')
    await act(() => changeAppState('background'))
    await act(() => changeAppState('active'))
    expect(analyze).toHaveBeenCalledTimes(2)
    expect(result.current.snapshot.status).toBe('analyzing')
  }
)

test('ignores late success and rejection after replacement, and completion does not restart', async () => {
  const oldSuccess = pending()
  const oldFailure = pending()
  const latest = pending()
  const { result } = await renderHook(() => useBoardAnalysis(board, false, 'standard'))

  await act(() => result.current.retry())
  await act(() => result.current.retry())
  await act(() => latest.resolve(answer(2)))
  expect(result.current.snapshot.analysis?.requestId).toBe(answer(2).requestId)
  expect(result.current.explanation?.bestMove).toBe('e2e4')
  await act(() => oldSuccess.resolve(answer(0)))
  await act(() => oldFailure.reject(new Error('old private engine error')))
  expect(result.current.snapshot.analysis?.requestId).toBe(answer(2).requestId)
  expect(result.current.snapshot.error).toBeNull()
  expect(analyze).toHaveBeenCalledTimes(3)
})

test('late success and rejection from a cancelled foreground owner cannot overwrite a resumed request', async () => {
  const success = pending()
  const failure = pending()
  const { result } = await renderHook(() => useBoardAnalysis(board, false, 'standard'))

  await act(() => changeAppState('background'))
  await act(() => changeAppState('active'))
  await act(() => changeAppState('background'))
  await act(() => changeAppState('active'))

  const currentId = result.current.snapshot.identity?.requestId

  await act(() => success.resolve(answer(0)))
  await act(() => failure.reject(new Error('cancelled error')))
  expect(result.current.snapshot.identity?.requestId).toBe(currentId)
  expect(result.current.snapshot.status).toBe('analyzing')
})

test('equivalent database snapshots, name edits, flip and redo do not restart; profile does', async () => {
  const current = { ...board, moves: ['e2e4', 'e7e5'], cursor: 1 }
  const { rerender } = await renderHook(
    ({ current, profile }: { current: BoardRecord; profile: AnalysisProfile }) =>
      useBoardAnalysis(current, false, profile),
    { initialProps: { current, profile: 'standard' as AnalysisProfile } }
  )

  await rerender({
    current: {
      ...current,
      name: 'Renamed',
      whitePlayer: 'Calum',
      blackPlayer: 'Dean',
      orientation: 'black',
      updatedAt: 20,
      moves: ['e2e4', 'c7c5'],
    },
    profile: 'standard',
  })

  expect(analyze).toHaveBeenCalledTimes(1)
  await rerender({ current: { ...current, moves: [...current.moves] }, profile: 'deep' })
  expect(analyze).toHaveBeenCalledTimes(2)
  expect(analyze.mock.calls[0][3].aborted).toBe(true)
  expect(analyze.mock.calls[1][2]).toBe(1000000)
})

test('hides old snapshots during render before position or board replacement effects', async () => {
  const finished = pending()
  const rendered: AnalysisState[] = []
  const { rerender } = await renderHook(
    ({ current }: { current: BoardRecord }) => {
      const analysis = useBoardAnalysis(current, false, 'standard')

      rendered.push(analysis.snapshot)

      return analysis
    },
    { initialProps: { current: board } }
  )

  await act(() => finished.resolve(answer(0)))
  rendered.length = 0
  await rerender({ current: { ...board, id: 'second' } })
  expect(rendered[0]).toMatchObject({ status: 'idle', analysis: null, identity: null })
  rendered.length = 0
  await rerender({ current: { ...board, id: 'second', moves: ['e2e4'], cursor: 1 } })
  expect(rendered[0]).toMatchObject({ status: 'idle', analysis: null, identity: null })
})

test('uses full visible history, not FEN or redo, and enforces the history cap without editing input', async () => {
  const moves = ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'e2e4']
  const current = { ...board, moves, cursor: 4 }
  const { rerender, result } = await renderHook(
    ({ current }: { current: BoardRecord }) => useBoardAnalysis(current, false, 'quick'),
    { initialProps: { current } }
  )

  expect(analyze.mock.calls[0][0]).toMatchObject({
    boardId: board.id,
    positionKey: positionKey(current),
  })

  expect(analyze.mock.calls[0][1]).toEqual(moves.slice(0, 4))
  expect(analyze.mock.calls[0][2]).toBe(25000)
  expect(analyze.mock.calls[0][4]).toBe(256)

  const atCap: BoardRecord = {
    ...board,
    moves: Array<string>(4096).fill('g1f3'),
    cursor: 4096,
    gameStatus: { finished: false, result: '*', reason: null },
  }

  await rerender({ current: atCap })
  expect(analyze.mock.calls[1][1]).toHaveLength(4096)

  const overCap = { ...atCap, moves: [...atCap.moves, 'g8f6'], cursor: 4097 }

  await rerender({ current: overCap })
  expect(result.current.snapshot.status).toBe('error')
  expect(result.current.snapshot.error).toContain('4,096')
  expect(analyze).toHaveBeenCalledTimes(2)
  expect(overCap.moves).toHaveLength(4097)
  expect(overCap.cursor).toBe(4097)
})

test('null is idle, failures use safe copy, retry replaces identity and invalid continuations are rejected', async () => {
  analyze.mockResolvedValueOnce(null)

  const { result } = await renderHook(() => useBoardAnalysis(board, false, 'standard'))

  expect(result.current.snapshot.status).toBe('idle')
  expect(result.current.snapshot.error).toBeNull()

  const originalId = result.current.snapshot.identity?.requestId

  analyze.mockRejectedValueOnce(new Error('private native failure'))
  await act(() => result.current.retry())
  expect(result.current.snapshot.error).toBe('Could not analyze this position. Retry analysis.')
  expect(result.current.snapshot.identity?.requestId).not.toBe(originalId)
  analyze.mockImplementationOnce(async identity => ({
    ...answer(0),
    ...identity,
    bestMove: 'd2d4',
  }))

  await act(() => result.current.retry())
  expect(result.current.explanation).toBeNull()
  expect(result.current.rejected).toBe(true)
})

test('missing boards and terminal positions cancel analysis without starting work', async () => {
  const { rerender, result } = await renderHook(
    ({ current, terminal }: { current: BoardRecord | null; terminal: boolean }) =>
      useBoardAnalysis(current, terminal, 'standard'),
    { initialProps: { current: board, terminal: false } }
  )

  await rerender({ current: board, terminal: true })
  expect(analyze.mock.calls[0][3].aborted).toBe(true)
  expect(result.current.snapshot.identity).toBeNull()
  await rerender({ current: null, terminal: false })
  expect(analyze).toHaveBeenCalledTimes(1)
})

test.each(['declared', 'legal'] as const)(
  'finished %s owner never starts live analysis while rewound',
  async kind => {
    const current: BoardRecord =
      kind === 'declared'
        ? {
            ...board,
            moves: ['e2e4'],
            cursor: 0,
            gameStatus: { finished: true, result: '1-0', reason: 'declared' },
          }
        : { ...board, moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], cursor: 0 }
    const { result, rerender } = await renderHook(() => useBoardAnalysis(current, false, 'quick'))

    await act(() => result.current.retry())
    await act(() => changeAppState('background'))
    await act(() => changeAppState('active'))
    mockFocused = false
    await rerender({})
    mockFocused = true
    await rerender({})
    expect(analyze).not.toHaveBeenCalled()
    expect(result.current.snapshot.status).toBe('idle')
    expect(result.current.explanation).toBeNull()
  }
)

test('a newly committed result cancels the exact live owner and hides completed evidence', async () => {
  const finish = pending()
  const { result, rerender } = await renderHook(
    ({ current }: { current: BoardRecord }) => useBoardAnalysis(current, false, 'quick'),
    { initialProps: { current: board } }
  )

  const signal = analyze.mock.calls[0][3]

  await act(() => finish.resolve(answer(0)))
  expect(result.current.snapshot.status).toBe('ready')
  await rerender({
    current: { ...board, gameStatus: { finished: true, result: '0-1', reason: 'declared' } },
  })

  expect(signal.aborted).toBe(true)
  expect(result.current.snapshot.status).toBe('idle')
  expect(result.current.explanation).toBeNull()
  expect(analyze).toHaveBeenCalledTimes(1)
})

test('same-cursor different history replaces the request even when the board ID is unchanged', async () => {
  const old = pending()
  const current = { ...board, moves: ['e2e4'], cursor: 1 }
  const { result, rerender } = await renderHook(
    ({ current }: { current: BoardRecord }) => useBoardAnalysis(current, false, 'standard'),
    { initialProps: { current } }
  )

  await rerender({ current: { ...current, moves: ['d2d4'] } })
  expect(analyze.mock.calls[0][3].aborted).toBe(true)
  expect(analyze.mock.calls[1][0].positionKey).not.toBe(analyze.mock.calls[0][0].positionKey)
  expect(analyze.mock.calls[1][1]).toEqual(['d2d4'])
  await act(() => old.resolve(answer(0)))
  expect(result.current.snapshot.identity?.requestId).toBe(analyze.mock.calls[1][0].requestId)
  expect(result.current.snapshot.analysis).toBeNull()
})
