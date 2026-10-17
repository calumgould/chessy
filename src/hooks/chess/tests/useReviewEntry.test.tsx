import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import { useReviewEntry } from '@/hooks/chess/useReviewEntry'

let mockFocused = true
let changeAppState: (state: AppStateStatus) => void

jest.mock('@react-navigation/native', () => ({ useIsFocused: () => mockFocused }))

beforeEach(() => {
  mockFocused = true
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

const pending = { ready: false, failed: false, hasReview: false, canStart: false }

it('waits for all reads and focus ownership, then starts once per intentional entry', async () => {
  const start = jest.fn(async () => {})
  const { rerender, unmount } = await renderHook(
    (props: typeof pending) => useReviewEntry({ ...props, start }),
    {
      initialProps: pending,
    }
  )

  expect(start).not.toHaveBeenCalled()
  await rerender({ ...pending, ready: true, canStart: true })
  expect(start).toHaveBeenCalledTimes(1)
  await rerender({ ...pending, ready: true, canStart: false })
  await rerender({ ...pending, ready: true, canStart: true })
  expect(start).toHaveBeenCalledTimes(1)
  await unmount()
  await renderHook(() => useReviewEntry({ ...pending, ready: true, canStart: true, start }))
  expect(start).toHaveBeenCalledTimes(2)
})

it('opens saved evidence without searching and does not calculate if it later disappears', async () => {
  const start = jest.fn(async () => {})
  const { rerender } = await renderHook(
    (props: typeof pending) => useReviewEntry({ ...props, start }),
    {
      initialProps: { ...pending, ready: true, canStart: true, hasReview: true },
    }
  )

  await rerender({ ...pending, ready: true, canStart: true, hasReview: false })
  expect(start).not.toHaveBeenCalled()
})

it.each(['blur', 'background', 'read error'] as const)(
  'consumes a pending entry on %s without starting on return or retry',
  async cause => {
    const start = jest.fn(async () => {})
    const { rerender } = await renderHook(
      (props: typeof pending) => useReviewEntry({ ...props, start }),
      {
        initialProps: pending,
      }
    )

    if (cause === 'blur') {
      mockFocused = false
      await rerender(pending)
    } else if (cause === 'background') {
      await act(() => {
        changeAppState('background')
        changeAppState('active')
      })
    } else {
      await rerender({ ...pending, failed: true })
    }

    mockFocused = true
    await rerender({ ...pending, ready: true, canStart: true })
    expect(start).not.toHaveBeenCalled()
  }
)

it('accepts a new explicit intent on a reused route and waits for its focus without rearming on return', async () => {
  const start = jest.fn(async () => {})
  const { rerender } = await renderHook(
    (props: Parameters<typeof useReviewEntry>[0]) => useReviewEntry(props),
    { initialProps: { ...pending, intentKey: 'first', ready: true, canStart: true, start } }
  )

  expect(start).toHaveBeenCalledTimes(1)
  mockFocused = false
  await rerender({ ...pending, intentKey: 'first', start })
  await rerender({ ...pending, intentKey: 'second', ready: true, canStart: true, start })
  expect(start).toHaveBeenCalledTimes(1)
  mockFocused = true
  await rerender({ ...pending, intentKey: 'second', ready: true, canStart: true, start })
  expect(start).toHaveBeenCalledTimes(2)
  await rerender({ ...pending, intentKey: 'second', ready: true, canStart: true, start })
  await rerender({
    ...pending,
    intentKey: 'third',
    ready: true,
    hasReview: true,
    canStart: false,
    start,
  })

  expect(start).toHaveBeenCalledTimes(2)
})

it('settles the initial progress shell when work starts and keeps it settled after a profile change', async () => {
  const start = jest.fn(async () => {})
  const nextStart = jest.fn(async () => {})
  const { result, rerender } = await renderHook(
    (props: Parameters<typeof useReviewEntry>[0]) => useReviewEntry(props),
    { initialProps: { ...pending, ready: true, canStart: true, start } }
  )

  expect(result.current.pending).toBe(true)
  await rerender({ ...pending, ready: true, canStart: true, started: true, start })
  expect(result.current.pending).toBe(false)
  await rerender({ ...pending, ready: true, canStart: true, started: false, start: nextStart })
  expect(result.current.pending).toBe(false)
  expect(start).toHaveBeenCalledTimes(1)
  expect(nextStart).not.toHaveBeenCalled()
})

it('does not restart on blur/foreground, cancelled or failed runs, or a changed start/profile callback', async () => {
  const start = jest.fn(async () => {})
  const nextStart = jest.fn(async () => {})
  const { rerender } = await renderHook(
    (props: Parameters<typeof useReviewEntry>[0]) => useReviewEntry(props),
    {
      initialProps: { ...pending, ready: true, canStart: true, start },
    }
  )

  expect(start).toHaveBeenCalledTimes(1)
  mockFocused = false
  await rerender({ ...pending, ready: true, canStart: false, start })
  await act(() => changeAppState('background'))
  mockFocused = true
  await act(() => changeAppState('active'))
  await rerender({ ...pending, ready: true, canStart: true, start: nextStart })
  expect(start).toHaveBeenCalledTimes(1)
  expect(nextStart).not.toHaveBeenCalled()
})
