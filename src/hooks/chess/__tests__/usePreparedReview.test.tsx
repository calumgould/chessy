import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import usePreparedReview from '@/hooks/chess/usePreparedReview'
import { deriveValidatedMoveReviews } from '@/utils/chess/review/moveReview'
import validateGameReview from '@/utils/chess/review/review'
import { buildSourceFrames, prepareReview } from '@/utils/chess/review/reviewPresentation'

let mockFocused = true
let changeAppState: (state: AppStateStatus) => void
const mockScheduled: { work: () => void; cancel: jest.Mock }[] = []

jest.mock('@react-navigation/native', () => ({ useIsFocused: () => mockFocused }))
jest.mock('@/utils/scheduleAfterPaint', () => ({
  __esModule: true,
  default: (work: () => void) => {
    const cancel = jest.fn()

    mockScheduled.push({ work, cancel })

    return cancel
  },
}))

const cycle = ['g1f3', 'g8f6', 'f3g1', 'f6g8']
const sourceMoves = Array.from({ length: 40 }, (_, index) => cycle[index % 4])
const review = validateGameReview({
  version: 1,
  engineVersion: 'Stockfish 19',
  profile: 'quick',
  nodes: 25000,
  sourceMoves,
  createdAt: 1,
  positions: Array.from({ length: 41 }, (_, ply) => ({
    ply,
    bestMove: cycle[ply % 4],
    lines: [
      {
        rank: 1,
        depth: 8,
        score: { unit: 'cp', value: 0, bound: 'exact' },
        pv: Array.from({ length: 8 }, (_, index) => cycle[(ply + index) % 4]),
      },
    ],
  })),
})
const frames = buildSourceFrames(sourceMoves)

beforeEach(() => {
  mockFocused = true
  mockScheduled.length = 0
  AppState.currentState = 'active'
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    changeAppState = listener

    return { remove: jest.fn() }
  })
  let now = 0
  jest.spyOn(performance, 'now').mockImplementation(() => (now += 10))
})

afterEach(async () => {
  await cleanup()
  jest.restoreAllMocks()
})

const finish = async () => {
  while (mockScheduled.length) {
    const task = mockScheduled.shift()!

    await act(() => task.work())
  }
}

it('defers preparation, yields incomplete work and publishes only the matching complete model', async () => {
  const { result, rerender } = await renderHook(
    ({ evidence }: { evidence: typeof review }) => usePreparedReview(evidence, frames),
    { initialProps: { evidence: review } }
  )

  expect(result.current).toMatchObject({ model: null, failed: false })
  await act(() => mockScheduled.shift()!.work())
  expect(result.current.model).toBeNull()
  const stale = mockScheduled.shift()!
  const replacement = validateGameReview({ ...review, createdAt: 2 })

  await rerender({ evidence: replacement })
  expect(stale.cancel).toHaveBeenCalled()
  await act(() => stale.work())
  expect(result.current.model).toBeNull()
  await finish()
  expect(result.current.model).toEqual(
    prepareReview(replacement, deriveValidatedMoveReviews(replacement), frames)
  )
})

it('cancels on blur and background, restarts interrupted work and reuses completed preparation', async () => {
  const { result, rerender, unmount } = await renderHook(() => usePreparedReview(review, frames))
  const blurred = mockScheduled.shift()!

  mockFocused = false
  await rerender({})
  expect(blurred.cancel).toHaveBeenCalled()
  await act(() => blurred.work())
  expect(result.current.model).toBeNull()
  mockFocused = true
  await rerender({})
  const backgrounded = mockScheduled.shift()!

  await act(() => changeAppState('background'))
  expect(backgrounded.cancel).toHaveBeenCalled()
  await act(() => backgrounded.work())
  expect(result.current.model).toBeNull()
  await act(() => changeAppState('active'))
  await finish()
  const completed = result.current.model

  expect(completed).not.toBeNull()
  await act(() => changeAppState('background'))
  await act(() => changeAppState('active'))
  expect(result.current.model).toBe(completed)
  expect(mockScheduled).toHaveLength(0)
  await unmount()
})
