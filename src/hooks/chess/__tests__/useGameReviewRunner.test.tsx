import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import useGameReviewRunner from '@/hooks/chess/useGameReviewRunner'
import runGameReview from '@/services/gameReview'
import type { BoardRecord } from '@/types/boards'
import type { GameReview, ValidatedGameReview } from '@/types/games'
import type { AnalysisProfile } from '@/types/settings'
import validateGameReview from '@/utils/chess/review/review'
import createChessyError from '@/utils/errors/ChessyError'

let mockFocused = true

jest.mock('@react-navigation/native', () => ({ useIsFocused: () => mockFocused }))
jest.mock('@/services/gameReview', () => ({ __esModule: true, default: jest.fn() }))

const run = jest.mocked(runGameReview)
const save = jest.fn<boolean, [string, GameReview]>()
const board: BoardRecord = {
  id: 'one',
  name: 'Game',
  moves: ['e2e4'],
  cursor: 1,
  orientation: 'white',
  createdAt: 1,
  updatedAt: 1,
}
const review = validateGameReview({
  version: 1,
  engineVersion: 'Stockfish 19',
  profile: 'quick',
  nodes: 25000,
  sourceMoves: ['e2e4'],
  createdAt: 1,
  positions: [
    {
      ply: 0,
      bestMove: 'e2e4',
      lines: [
        { rank: 1, depth: 8, pv: ['e2e4'], score: { unit: 'cp', value: 20, bound: 'exact' } },
      ],
    },
    {
      ply: 1,
      bestMove: 'e7e5',
      lines: [
        { rank: 1, depth: 8, pv: ['e7e5'], score: { unit: 'cp', value: -20, bound: 'exact' } },
      ],
    },
  ],
})
const pending = () => {
  let resolve!: (value: ValidatedGameReview | null) => void
  let reject!: (error: Error) => void

  run.mockReturnValueOnce(
    new Promise((done, fail) => {
      resolve = done
      reject = fail
    })
  )

  return { resolve, reject }
}

let changeAppState: (state: AppStateStatus) => void

beforeEach(() => {
  mockFocused = true
  run.mockReset()
  save.mockReset()
  save.mockReturnValue(true)
  run.mockImplementation(() => new Promise(() => {}))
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

it('allows an explicit restart after batched inactive and active events without resuming', async () => {
  const { result } = await renderHook(() => useGameReviewRunner(board, 'quick', save))

  await act(() => {
    void result.current.start()
  })

  const signal = run.mock.calls[0][1]

  await act(() => {
    changeAppState('inactive')
    changeAppState('active')
  })

  expect(signal.aborted).toBe(true)
  expect(result.current.canStart).toBe(true)
  expect(result.current.snapshot.status).toBe('cancelled')
  expect(run).toHaveBeenCalledTimes(1)
  await act(() => {
    void result.current.start()
  })

  expect(run).toHaveBeenCalledTimes(2)
  expect(save).not.toHaveBeenCalled()
})

it('retries an unsaved result after batched inactive and active events without another search', async () => {
  run.mockResolvedValueOnce(review)
  save.mockImplementationOnce(() => {
    throw new Error('write failed')
  })

  const { result } = await renderHook(() => useGameReviewRunner(board, 'quick', save))

  await act(() => result.current.start())
  expect(result.current.snapshot.status).toBe('unsaved')
  await act(() => {
    changeAppState('inactive')
    result.current.retrySave()
    changeAppState('active')
  })

  expect(save).toHaveBeenCalledTimes(1)
  expect(result.current.snapshot.unsavedReview).toBe(review)
  await act(() => result.current.retrySave())
  expect(save).toHaveBeenCalledTimes(2)
  expect(run).toHaveBeenCalledTimes(1)
  expect(result.current.snapshot).toMatchObject({ status: 'saved', unsavedReview: null })
})

it('starts only on demand, reports progress and saves only a completed result', async () => {
  const finish = pending()
  const { result } = await renderHook(() => useGameReviewRunner(board, 'quick', save))

  expect(run).not.toHaveBeenCalled()
  expect(result.current.snapshot.status).toBe('idle')
  await act(() => {
    void result.current.start()
  })

  await act(() => run.mock.calls[0][2]?.({ completedPositions: 1, totalPositions: 2, ply: 0 }))
  expect(result.current.snapshot.progress?.completedPositions).toBe(1)
  expect(save).not.toHaveBeenCalled()
  await act(() => finish.resolve(review))
  expect(save).toHaveBeenCalledWith(board.id, review)
  expect(result.current.snapshot).toMatchObject({ status: 'saved', unsavedReview: null })
})

it.each(['cancel', 'blur', 'background', 'unmount'] as const)(
  'cancels on %s and never saves or publishes a late completion',
  async (cause) => {
    const finish = pending()
    const { result, rerender, unmount } = await renderHook(() =>
      useGameReviewRunner(board, 'quick', save)
    )

    await act(() => {
      void result.current.start()
    })

    const signal = run.mock.calls[0][1]

    if (cause === 'cancel') {
      await act(() => result.current.cancel())
    }

    if (cause === 'blur') {
      mockFocused = false
      await rerender({})
    }

    if (cause === 'background') {
      await act(() => changeAppState('inactive'))
    }

    if (cause === 'unmount') {
      await unmount()
    }

    expect(signal.aborted).toBe(true)
    await act(() => finish.resolve(review))
    expect(save).not.toHaveBeenCalled()

    if (cause !== 'unmount') {
      expect(result.current.snapshot.status).toBe('cancelled')
      mockFocused = true
      await act(() => changeAppState('active'))
      await rerender({})
      expect(run).toHaveBeenCalledTimes(1)
      expect(result.current.snapshot.status).toBe('cancelled')
    }
  }
)

it.each(['board', 'source', 'profile'] as const)(
  'invalidates changed %s ownership including redo',
  async (change) => {
    const finish = pending()
    const { result, rerender } = await renderHook(
      ({ current, profile }: { current: BoardRecord; profile: AnalysisProfile }) =>
        useGameReviewRunner(current, profile, save),
      { initialProps: { current: board, profile: 'quick' as AnalysisProfile } }
    )

    await act(() => {
      void result.current.start()
    })

    await rerender({
      current:
        change === 'board'
          ? { ...board, id: 'two' }
          : change === 'source'
            ? { ...board, moves: ['e2e4', 'e7e5'], cursor: 0 }
            : board,
      profile: change === 'profile' ? 'deep' : 'quick',
    })

    expect(run.mock.calls[0][1].aborted).toBe(true)
    expect(result.current.snapshot.status).toBe('idle')
    await act(() => finish.resolve(review))
    expect(save).not.toHaveBeenCalled()
  }
)

it('does not interrupt cursor, rename, flip or equal history snapshots', async () => {
  const finish = pending()
  const { result, rerender } = await renderHook(
    ({ current }: { current: BoardRecord }) => useGameReviewRunner(current, 'quick', save),
    { initialProps: { current: board } }
  )

  await act(() => {
    void result.current.start()
  })

  await rerender({
    current: {
      ...board,
      cursor: 0,
      orientation: 'black',
      name: 'Renamed',
      updatedAt: 10,
      moves: [...board.moves],
    },
  })

  expect(run.mock.calls[0][1].aborted).toBe(false)
  expect(run.mock.calls[0][0].sourceMoves).toEqual(['e2e4'])
  await act(() => finish.resolve(review))
  expect(save).toHaveBeenCalledTimes(1)
})

it('retains a failed save for explicit retry without another search and keeps it through blur', async () => {
  run.mockResolvedValueOnce(review)
  save.mockImplementationOnce(() => {
    throw new Error('write failed')
  })

  const { result, rerender } = await renderHook(() => useGameReviewRunner(board, 'quick', save))

  await act(() => result.current.start())
  expect(result.current.snapshot).toMatchObject({
    status: 'unsaved',
    unsavedReview: review,
    progress: { completedPositions: 2, totalPositions: 2, ply: 1 },
    error: expect.stringContaining('could not be saved'),
  })

  expect(result.current.canStart).toBe(false)
  expect(result.current.canRetrySave).toBe(true)
  mockFocused = false
  await rerender({})
  expect(result.current.canRetrySave).toBe(false)
  await act(() => result.current.retrySave())
  expect(save).toHaveBeenCalledTimes(1)
  mockFocused = true
  await rerender({})
  expect(result.current.canRetrySave).toBe(true)
  await act(() => result.current.retrySave())
  expect(save).toHaveBeenCalledTimes(2)
  expect(run).toHaveBeenCalledTimes(1)
  expect(result.current.snapshot).toMatchObject({
    status: 'saved',
    unsavedReview: null,
    error: null,
  })
})

it.each(['stale', 'missing', 'invalid'] as const)(
  'does not publish or retain a completion rejected by the final %s transaction guard',
  async (code) => {
    run.mockResolvedValueOnce(review)
    save.mockImplementationOnce(() => {
      throw createChessyError(`command.${code}`, 'Review rejected', {
        userMessage: 'Run a new review.',
      })
    })

    const { result } = await renderHook(() => useGameReviewRunner(board, 'quick', save))

    await act(() => result.current.start())
    expect(result.current.snapshot).toMatchObject({
      status: 'error',
      unsavedReview: null,
      error: 'Run a new review.',
    })

    await act(() => result.current.retrySave())
    expect(save).toHaveBeenCalledTimes(1)
  }
)

it('drops unsaved results on source change and cannot retry saving them', async () => {
  run.mockResolvedValueOnce(review)
  save.mockImplementationOnce(() => {
    throw new Error('stale transaction')
  })

  const { result, rerender } = await renderHook(
    ({ current }: { current: BoardRecord }) => useGameReviewRunner(current, 'quick', save),
    { initialProps: { current: board } }
  )

  await act(() => result.current.start())
  await rerender({ current: { ...board, moves: ['d2d4'] } })
  expect(result.current.snapshot.unsavedReview).toBeNull()
  await act(() => result.current.retrySave())
  expect(save).toHaveBeenCalledTimes(1)
})

it('drops unsaved evidence on a profile change without searching or saving it again', async () => {
  run.mockResolvedValueOnce(review)
  save.mockImplementationOnce(() => {
    throw new Error('write failed')
  })

  const { result, rerender } = await renderHook(
    ({ profile }: { profile: AnalysisProfile }) => useGameReviewRunner(board, profile, save),
    { initialProps: { profile: 'quick' as AnalysisProfile } }
  )

  await act(() => result.current.start())
  await rerender({ profile: 'deep' })
  expect(result.current.snapshot).toMatchObject({ status: 'idle', unsavedReview: null })
  await act(() => result.current.retrySave())
  expect(save).toHaveBeenCalledTimes(1)
  expect(run).toHaveBeenCalledTimes(1)
})

it('does not resurrect an old unsaved result after leaving and returning to the same source', async () => {
  run.mockResolvedValueOnce(review)
  save.mockImplementationOnce(() => {
    throw new Error('write failed')
  })

  const { result, rerender } = await renderHook(
    ({ current }: { current: BoardRecord }) => useGameReviewRunner(current, 'quick', save),
    { initialProps: { current: board } }
  )

  await act(() => result.current.start())
  await rerender({ current: { ...board, id: 'two' } })
  await rerender({ current: board })
  expect(result.current.snapshot).toMatchObject({ status: 'idle', unsavedReview: null })
  await act(() => result.current.retrySave())
  expect(save).toHaveBeenCalledTimes(1)
})

it('retains final processed ply through save and the durable-read handoff without allowing a rerun', async () => {
  run.mockResolvedValueOnce(review)

  const { result, rerender } = await renderHook(
    ({ completed }: { completed: boolean }) =>
      useGameReviewRunner(board, 'quick', save, { hasCompletedReview: completed }),
    { initialProps: { completed: false } }
  )

  await act(() => result.current.start())
  expect(result.current.snapshot).toMatchObject({
    status: 'saved',
    unsavedReview: null,
    progress: { completedPositions: 2, totalPositions: 2, ply: 1 },
  })

  expect(result.current.canStart).toBe(false)
  await act(() => result.current.start())
  await rerender({ completed: true })
  expect(result.current.snapshot.progress?.ply).toBe(1)
  expect(result.current.snapshot.status).toBe('saved')
  expect(result.current.canStart).toBe(false)
  expect(run).toHaveBeenCalledTimes(1)
})

it('never searches a cached completed review, including focus and profile changes', async () => {
  const { result, rerender } = await renderHook(
    ({ profile }: { profile: AnalysisProfile }) =>
      useGameReviewRunner(board, profile, save, { hasCompletedReview: true }),
    { initialProps: { profile: 'quick' as AnalysisProfile } }
  )

  await act(() => result.current.start())
  mockFocused = false
  await rerender({ profile: 'deep' })
  mockFocused = true
  await rerender({ profile: 'deep' })
  await act(() => result.current.start())
  expect(result.current.canStart).toBe(false)
  expect(run).not.toHaveBeenCalled()
})

it.each(['unreadable', 'completed'] as const)(
  'a new %s resource cancels active review ownership before a late save',
  async (reason) => {
    const finish = pending()
    const { result, rerender } = await renderHook(
      ({ eligible, completed }: { eligible: boolean; completed: boolean }) =>
        useGameReviewRunner(board, 'quick', save, { eligible, hasCompletedReview: completed }),
      { initialProps: { eligible: true, completed: false } }
    )

    await act(() => {
      void result.current.start()
    })

    await rerender({ eligible: reason !== 'unreadable', completed: reason === 'completed' })
    expect(run.mock.calls[0][1].aborted).toBe(true)
    await act(() => finish.resolve(review))
    expect(save).not.toHaveBeenCalled()
    expect(result.current.canStart).toBe(false)
  }
)

it('explicit full-game review still runs for a finished game, including every saved prefix', async () => {
  const finished: BoardRecord = {
    ...board,
    cursor: 0,
    gameStatus: { finished: true, result: '1-0', reason: 'declared' },
  }
  const { result } = await renderHook(() => useGameReviewRunner(finished, 'quick', save))

  await act(() => {
    void result.current.start()
  })

  expect(run.mock.calls[0][0].sourceMoves).toEqual(board.moves)
})

it('cannot start while blurred, backgrounded or missing a saved source', async () => {
  mockFocused = false

  const { result, rerender } = await renderHook(
    ({ current }: { current: BoardRecord | null }) => useGameReviewRunner(current, 'quick', save),
    { initialProps: { current: board as BoardRecord | null } }
  )

  await act(() => {
    changeAppState('inactive')
    changeAppState('active')
  })

  await act(() => result.current.start())
  expect(run).not.toHaveBeenCalled()
  mockFocused = true
  await rerender({ current: board })
  await act(() => changeAppState('background'))
  await act(() => result.current.start())
  await act(() => changeAppState('active'))
  await rerender({ current: null })
  await act(() => result.current.start())
  await rerender({ current: { ...board, moves: [] } })
  await act(() => result.current.start())
  expect(run).not.toHaveBeenCalled()
  expect(result.current.canStart).toBe(false)
})

it('ignores replaced-run success and failure and exposes retryable safe errors', async () => {
  const old = pending()
  const failing = pending()
  const latest = pending()
  const { result } = await renderHook(() => useGameReviewRunner(board, 'quick', save))

  await act(() => {
    void result.current.start()
  })

  await act(() => {
    void result.current.start()
  })

  await act(() => {
    void result.current.start()
  })

  await act(() => old.resolve(review))
  await act(() => failing.reject(new Error('private error')))
  expect(result.current.snapshot.status).toBe('running')
  expect(save).not.toHaveBeenCalled()
  await act(() => latest.reject(new Error('no usable evidence')))
  expect(result.current.snapshot.error).toContain('deeper analysis profile')
  expect(result.current.snapshot.error).not.toContain('private')
  run.mockResolvedValueOnce(review)
  await act(() => result.current.start())
  expect(result.current.snapshot.status).toBe('saved')
})
