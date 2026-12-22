import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import useBoardAnalysis from '@/hooks/chess/useBoardAnalysis'
import analyzePosition from '@/services/stockfish'
import type { AnalysisResult, AnalysisState } from '@/types/analysis'
import type { BoardRecord } from '@/types/boards'
import type { AnalysisProfile } from '@/types/settings'
import * as explanations from '@/utils/chess/analysis/explanations'
import { positionKey, replayMoves } from '@/utils/chess/board/position'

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

  expect(rendered.every((current) => current === snapshot)).toBe(true)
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
  async (change) => {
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
  async (kind) => {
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
  analyze.mockImplementationOnce(async (identity) => ({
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
  async (kind) => {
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

test('pending local mate is terminal at the end but analyzes its rewound history until confirmed', async () => {
  const current: BoardRecord = {
    ...board,
    moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'],
    cursor: 4,
    completed: false,
    gameStatus: { finished: true, result: '0-1', reason: 'checkmate' },
  }
  const { result, rerender } = await renderHook(
    ({ saved }: { saved: BoardRecord }) => useBoardAnalysis(saved, saved.cursor === 4, 'quick'),
    { initialProps: { saved: current } }
  )

  expect(analyze).not.toHaveBeenCalled()
  expect(result.current.snapshot.status).toBe('idle')
  await rerender({ saved: { ...current, cursor: 2 } })
  expect(analyze).toHaveBeenCalledTimes(1)
  expect(analyze.mock.calls[0][1]).toEqual(['f2f3', 'e7e5'])
  await rerender({ saved: current })
  expect(analyze.mock.calls[0][3].aborted).toBe(true)
  expect(result.current.snapshot.status).toBe('idle')
  await rerender({ saved: { ...current, completed: true, cursor: 2 } })
  expect(analyze).toHaveBeenCalledTimes(1)
})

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

const legalAnswer = (index: number, preferred?: string, value = 20): AnalysisResult => {
  const moves = analyze.mock.calls[index][1]
  const bestMove = preferred ?? replayMoves(moves).moves({ verbose: true })[0].lan

  return {
    ...analyze.mock.calls[index][0],
    complete: true,
    bestMove,
    lines: [{ rank: 1, depth: 8, pv: [bestMove], score: { unit: 'cp', value, bound: 'exact' } }],
  }
}

test('reopen publishes current suggestions before a serialized prior-prefix backfill and keeps them through grading failure/retry', async () => {
  const currentSearch = pending()
  const priorSearch = pending()
  const current = { ...board, moves: ['e2e4', 'e7e5'], cursor: 2 }
  const { result, rerender } = await renderHook(
    ({ current }: { current: BoardRecord }) => useBoardAnalysis(current, false, 'quick'),
    { initialProps: { current } }
  )

  expect(analyze).toHaveBeenCalledTimes(1)
  expect(analyze.mock.calls[0][4]).toBe(256)
  expect(result.current.lastMoveSan).toBe('e5')
  await act(() => currentSearch.resolve(legalAnswer(0, 'g1f3')))

  const suggestions = result.current.snapshot

  expect(result.current.explanation?.bestMove).toBe('g1f3')
  expect(result.current.lastMoveFeedback?.status).toBe('analyzing')
  expect(analyze.mock.calls[1][1]).toEqual(['e2e4'])
  expect(analyze.mock.calls[1][4]).toBeUndefined()
  expect(analyze.mock.calls[1][0].requestId).not.toBe(analyze.mock.calls[0][0].requestId)
  await rerender({
    current: {
      ...current,
      name: 'Renamed',
      orientation: 'black',
      moves: [...current.moves, 'g1f3'],
    },
  })

  expect(analyze).toHaveBeenCalledTimes(2)
  await act(() => priorSearch.reject(new Error('private backfill failure')))
  expect(result.current.snapshot).toBe(suggestions)
  expect(result.current.lastMoveFeedback).toMatchObject({ status: 'error', move: null })
  expect(result.current.lastMoveFeedback?.error).not.toContain('private')

  const retrySearch = pending()

  await act(() => result.current.retryLastMove())
  expect(analyze).toHaveBeenCalledTimes(3)
  expect(analyze.mock.calls[2][1]).toEqual(['e2e4'])
  expect(result.current.snapshot).toBe(suggestions)
  await act(() => retrySearch.resolve(legalAnswer(2, 'e7e5')))
  expect(result.current.lastMoveFeedback).toMatchObject({
    status: 'ready',
    move: { playedSan: 'e5', grade: 'book' },
  })

  expect(result.current.snapshot).toBe(suggestions)
})

test('reuses the immediate completed prefix for manual moves, undo and redo, without grading cursor zero', async () => {
  const first = pending()
  const { result, rerender } = await renderHook(
    ({ current }: { current: BoardRecord }) => useBoardAnalysis(current, false, 'standard'),
    { initialProps: { current: board } }
  )

  expect(result.current.lastMoveFeedback).toBeNull()
  await act(() => first.resolve(legalAnswer(0, 'e2e4')))

  const second = pending()
  const current = { ...board, moves: ['d2d4', 'd7d5'], cursor: 1 }

  await rerender({ current })
  await act(() => second.resolve(legalAnswer(1, 'd7d5')))
  expect(analyze).toHaveBeenCalledTimes(2)
  expect(result.current.lastMoveFeedback).toMatchObject({
    status: 'ready',
    move: { ply: 1, playedSan: 'd4', preferredSan: 'e4' },
  })

  const third = pending()

  await rerender({ current: { ...current, cursor: 2 } })
  expect(result.current.lastMoveFeedback?.move).toBeNull()
  await act(() => third.resolve(legalAnswer(2, 'g1f3')))
  expect(analyze).toHaveBeenCalledTimes(3)
  expect(result.current.lastMoveFeedback).toMatchObject({
    status: 'ready',
    move: { ply: 2, playedSan: 'd5' },
  })

  for (const cursor of [1, 2]) {
    const search = pending()

    await rerender({ current: { ...current, cursor } })

    const index = analyze.mock.calls.length - 1

    await act(() => search.resolve(legalAnswer(index, cursor === 1 ? 'd7d5' : 'g1f3')))
    expect(result.current.lastMoveFeedback?.move?.ply).toBe(cursor)
    expect(analyze.mock.calls.length).toBe(index + 1)
  }
})

test.each(['blur', 'background'] as const)(
  'resumes interrupted backfill after %s without rerunning completed suggestions, and ignores the late response',
  async (kind) => {
    const currentSearch = pending()
    const interrupted = pending()
    const current = { ...board, moves: ['e2e4'], cursor: 1 }
    const { result, rerender } = await renderHook(() => useBoardAnalysis(current, false, 'quick'))

    await act(() => currentSearch.resolve(legalAnswer(0, 'e7e5')))

    const suggestions = result.current.snapshot
    const interrupt = async (active: boolean) => {
      if (kind === 'blur') {
        mockFocused = active
        await rerender({})
      } else {
        await act(() => changeAppState(active ? 'active' : 'background'))
      }
    }

    await interrupt(false)
    expect(analyze.mock.calls[1][3].aborted).toBe(true)
    expect(result.current.snapshot).toBe(suggestions)
    expect(result.current.lastMoveFeedback?.status).toBe('idle')

    const resumed = pending()

    await interrupt(true)
    expect(analyze).toHaveBeenCalledTimes(3)
    expect(analyze.mock.calls[2][1]).toEqual([])
    expect(result.current.snapshot).toBe(suggestions)
    await act(() => interrupted.resolve(legalAnswer(1, 'd2d4', 500)))
    expect(result.current.lastMoveFeedback?.move).toBeNull()
    await act(() => resumed.resolve(legalAnswer(2, 'e2e4')))
    expect(result.current.lastMoveFeedback).toMatchObject({
      status: 'ready',
      move: { playedSan: 'e4', grade: 'book' },
    })

    await interrupt(false)
    await interrupt(true)
    expect(analyze).toHaveBeenCalledTimes(3)
  }
)

test('fast replacement aborts only the active stage and never queues skipped-ply grading or publishes old feedback', async () => {
  const firstCurrent = pending()
  const firstPrior = pending()
  const skipped = pending()
  const latest = pending()
  const current = { ...board, moves: ['e2e4'], cursor: 1 }
  const { result, rerender } = await renderHook(
    ({ current }: { current: BoardRecord }) => useBoardAnalysis(current, false, 'quick'),
    { initialProps: { current } }
  )

  await act(() => firstCurrent.resolve(legalAnswer(0, 'e7e5')))
  await rerender({ current: { ...current, moves: ['e2e4', 'e7e5'], cursor: 2 } })
  expect(analyze.mock.calls[1][3].aborted).toBe(true)
  await rerender({ current: { ...current, moves: ['d2d4', 'd7d5', 'g1f3'], cursor: 3 } })
  expect(analyze.mock.calls[2][3].aborted).toBe(true)
  await act(() => firstPrior.reject(new Error('old failure')))
  await act(() => skipped.resolve(legalAnswer(2, 'g1f3')))
  expect(result.current.lastMoveFeedback?.move).toBeNull()
  expect(analyze).toHaveBeenCalledTimes(4)

  const latestPrior = pending()

  await act(() => latest.resolve(legalAnswer(3, 'g8f6')))
  expect(analyze.mock.calls[4][1]).toEqual(['d2d4', 'd7d5'])
  await act(() => latestPrior.resolve(legalAnswer(4, 'g1f3')))
  expect(result.current.lastMoveFeedback).toMatchObject({
    status: 'ready',
    move: { ply: 3, playedSan: 'Nf3' },
  })

  expect(analyze).toHaveBeenCalledTimes(5)
})

test.each(['board', 'profile', 'branch'] as const)(
  '%s changes cannot reuse another prior-prefix cache entry',
  async (kind) => {
    analyze.mockImplementation(async (identity, moves) => ({
      ...identity,
      complete: true,
      bestMove: replayMoves(moves).moves({ verbose: true })[0].lan,
      lines: [
        {
          rank: 1,
          depth: 8,
          pv: [replayMoves(moves).moves({ verbose: true })[0].lan],
          score: { unit: 'cp', value: 0, bound: 'exact' },
        },
      ],
    }))

    const current = { ...board, moves: ['e2e4', 'e7e5'], cursor: 1 }
    const { result, rerender } = await renderHook(
      ({ current, profile }: { current: BoardRecord; profile: AnalysisProfile }) =>
        useBoardAnalysis(current, false, profile),
      { initialProps: { current, profile: 'quick' as AnalysisProfile } }
    )

    expect(analyze).toHaveBeenCalledTimes(2)
    await rerender({ current: { ...current, cursor: 2 }, profile: 'quick' })
    expect(analyze).toHaveBeenCalledTimes(3)
    expect(result.current.lastMoveFeedback?.move?.ply).toBe(2)
    await rerender({
      current: {
        ...current,
        cursor: 2,
        ...(kind === 'board'
          ? { id: 'other' }
          : kind === 'branch'
            ? { moves: ['d2d4', 'd7d5'] }
            : {}),
      },
      profile: kind === 'profile' ? 'deep' : 'quick',
    })

    expect(analyze).toHaveBeenCalledTimes(5)
    expect(analyze.mock.calls[4][1]).toEqual(kind === 'branch' ? ['d2d4'] : ['e2e4'])
    expect(analyze.mock.calls[4][0].boardId).toBe(kind === 'board' ? 'other' : board.id)
    expect(analyze.mock.calls[4][2]).toBe(kind === 'profile' ? 1000000 : 25000)
    expect(result.current.lastMoveFeedback?.move?.playedSan).toBe(kind === 'branch' ? 'd5' : 'e5')
  }
)

test.each(['null', 'identity', 'incomplete'] as const)(
  'unusable %s backfill stays unavailable and retries only grading',
  async (kind) => {
    const currentSearch = pending()
    const prior = pending()
    const current = { ...board, moves: ['e2e4'], cursor: 1 }
    const { result } = await renderHook(() => useBoardAnalysis(current, false, 'quick'))

    await act(() => currentSearch.resolve(legalAnswer(0, 'e7e5')))

    const suggestions = result.current.snapshot
    const invalid = legalAnswer(1, 'e2e4')

    if (kind === 'identity') {
      invalid.requestId = 'stale'
    }

    if (kind === 'incomplete') {
      invalid.complete = false
    }

    await act(() => prior.resolve(kind === 'null' ? null : invalid))
    expect(result.current.lastMoveFeedback).toMatchObject({ status: 'unavailable', move: null })
    expect(result.current.snapshot).toBe(suggestions)
    await act(() => result.current.retryLastMove())
    expect(analyze).toHaveBeenCalledTimes(3)
    expect(analyze.mock.calls[2][1]).toEqual([])
    expect(result.current.snapshot).toBe(suggestions)
  }
)

test('current-position failure starts no grading search and move-feedback retry restarts current analysis', async () => {
  analyze.mockRejectedValueOnce(new Error('private current failure'))

  const current = { ...board, moves: ['e2e4'], cursor: 1 }
  const { result } = await renderHook(() => useBoardAnalysis(current, false, 'quick'))

  expect(analyze).toHaveBeenCalledTimes(1)
  expect(result.current.snapshot.status).toBe('error')
  expect(result.current.lastMoveFeedback).toMatchObject({ status: 'error', move: null })
  await act(() => result.current.retryLastMove())
  expect(analyze.mock.calls[1][1]).toEqual(['e2e4'])
  expect(analyze.mock.calls[1][4]).toBe(256)
})

test('hides a completed grade on the first render of a replacement history', async () => {
  const currentSearch = pending()
  const prior = pending()
  const rendered: (string | null)[] = []
  const current = { ...board, moves: ['e2e4'], cursor: 1 }
  const { result, rerender } = await renderHook(
    ({ current }: { current: BoardRecord }) => {
      const analysis = useBoardAnalysis(current, false, 'quick')

      rendered.push(analysis.lastMoveFeedback?.move?.playedSan ?? null)

      return analysis
    },
    { initialProps: { current } }
  )

  await act(() => currentSearch.resolve(legalAnswer(0, 'e7e5')))
  await act(() => prior.resolve(legalAnswer(1, 'e2e4')))
  expect(result.current.lastMoveFeedback?.move?.playedSan).toBe('e4')
  rendered.length = 0
  await rerender({ current: { ...current, moves: ['d2d4'] } })
  expect(rendered[0]).toBeNull()
  expect(result.current.lastMoveSan).toBe('d4')
})

test('valid bounded evidence finishes with an honest unavailable grade, not repeated searches', async () => {
  const currentSearch = pending()
  const prior = pending()
  const current = { ...board, moves: ['e2e4'], cursor: 1 }
  const { result } = await renderHook(() => useBoardAnalysis(current, false, 'quick'))
  const bounded = legalAnswer(0, 'e7e5')

  bounded.lines[0].score.bound = 'lower'
  await act(() => currentSearch.resolve(bounded))
  await act(() => prior.resolve(legalAnswer(1, 'd2d4')))
  expect(result.current.lastMoveFeedback).toMatchObject({
    status: 'ready',
    move: { grade: 'unavailable', lossCp: null },
  })

  expect(result.current.explanation?.bestMove).toBe('e7e5')
  await act(() => changeAppState('background'))
  await act(() => changeAppState('active'))
  expect(analyze).toHaveBeenCalledTimes(2)
})

test('unmount aborts the active prior-prefix request', async () => {
  const currentSearch = pending()
  const prior = pending()
  const current = { ...board, moves: ['e2e4'], cursor: 1 }
  const { unmount } = await renderHook(() => useBoardAnalysis(current, false, 'quick'))

  await act(() => currentSearch.resolve(legalAnswer(0, 'e7e5')))
  expect(analyze.mock.calls[1][3].aborted).toBe(false)
  await unmount()
  expect(analyze.mock.calls[1][3].aborted).toBe(true)
  await act(() => prior.resolve(legalAnswer(1, 'e2e4')))
  expect(analyze).toHaveBeenCalledTimes(2)
})
