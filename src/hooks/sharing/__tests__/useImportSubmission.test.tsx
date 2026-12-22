import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import useImportSubmission from '@/hooks/sharing/useImportSubmission'

let changeAppState: (state: AppStateStatus) => void
const mockScheduled: { work: () => void; cancel: jest.Mock }[] = []

jest.mock('@/utils/scheduleAfterPaint', () => ({
  __esModule: true,
  default: (work: () => void) => {
    const cancel = jest.fn()

    mockScheduled.push({ work, cancel })

    return cancel
  },
}))

beforeEach(() => {
  mockScheduled.length = 0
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

const snapshot = { pgn: '1. e4 *', name: 'Game', whitePlayer: 'White', blackPlayer: '' }

it('shows busy before committing a snapshot once, and allows retry after failure', async () => {
  const commit = jest.fn().mockReturnValueOnce(false).mockReturnValue(true)
  const onCommitted = jest.fn()
  const { result } = await renderHook(() =>
    useImportSubmission({ owner: 'manual', ready: true, commit, onCommitted })
  )
  const submitted = { ...snapshot }

  await act(() => {
    result.current.submit(submitted)
    result.current.submit(submitted)
  })

  submitted.name = 'Changed after submit'
  expect(result.current.busy).toBe(true)
  expect(commit).not.toHaveBeenCalled()
  expect(mockScheduled).toHaveLength(1)
  await act(() => mockScheduled[0].work())
  expect(commit).toHaveBeenCalledWith(snapshot)
  expect(result.current.busy).toBe(false)
  expect(onCommitted).not.toHaveBeenCalled()
  await act(() => result.current.submit(snapshot))
  await act(() => {
    mockScheduled[1].work()
    mockScheduled[1].work()
    result.current.submit(snapshot)
  })

  expect(commit).toHaveBeenCalledTimes(2)
  expect(onCommitted).toHaveBeenCalledTimes(1)
})

it.each(['close', 'replacement', 'unready', 'background', 'unmount'] as const)(
  'cancels precommit work on %s, including a late queued callback',
  async (cause) => {
    const commit = jest.fn().mockReturnValue(true)
    const onCommitted = jest.fn()
    const { result, rerender, unmount } = await renderHook(
      ({ owner, ready }: { owner: string; ready: boolean }) =>
        useImportSubmission({ owner, ready, commit, onCommitted }),
      { initialProps: { owner: 'one', ready: true } }
    )

    await act(() => result.current.submit(snapshot))

    const queued = mockScheduled[0]

    if (cause === 'close') {
      await act(() => result.current.cancel())
    }

    if (cause === 'replacement') {
      await rerender({ owner: 'two', ready: true })
    }

    if (cause === 'unready') {
      await rerender({ owner: 'one', ready: false })
    }

    if (cause === 'background') {
      await act(() => {
        changeAppState('inactive')
        changeAppState('active')
      })
    }

    if (cause === 'unmount') {
      await unmount()
    }

    await act(() => queued.work())
    expect(queued.cancel).toHaveBeenCalled()
    expect(commit).not.toHaveBeenCalled()
    expect(onCommitted).not.toHaveBeenCalled()
  }
)
