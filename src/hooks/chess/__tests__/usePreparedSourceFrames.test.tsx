import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import usePreparedSourceFrames from '@/hooks/chess/usePreparedSourceFrames'
import * as presentation from '@/utils/chess/review/reviewPresentation'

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

beforeEach(() => {
  mockFocused = true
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

const finish = async () => {
  while (mockScheduled.length) {
    const task = mockScheduled.shift()!

    await act(() => task.work())
  }
}

const moves = Array.from({ length: 10 }, () => ['g1f3', 'g8f6', 'f3g1', 'f6g8']).flat()

it.each([{ line: moves }, { line: ['f2f3', 'e7e5', 'g2g4', 'd8h4'] }, { line: [] }])(
  'prepares matching pure frames in bounded tasks and reuses equal move content',
  async ({ line }) => {
    const builder = jest.spyOn(presentation, 'createSourceFrameBuilder')
    const { result, rerender } = await renderHook(
      ({ line }: { line: string[] }) => usePreparedSourceFrames('one', line),
      { initialProps: { line } }
    )

    expect(builder).not.toHaveBeenCalled()
    expect(result.current).toMatchObject({ status: 'loading', frames: null })

    const first = mockScheduled.shift()!

    await act(() => first.work())

    if (line.length > 16) {
      expect(result.current.status).toBe('loading')
      expect(mockScheduled).toHaveLength(1)
    }

    await finish()
    expect(builder).toHaveBeenCalledTimes(1)
    expect(result.current.status).toBe('ready')
    expect(result.current.frames).toEqual(presentation.buildSourceFrames(line))

    const frames = result.current.frames

    await rerender({ line: [...line] })
    expect(result.current.frames).toBe(frames)
    expect(mockScheduled).toHaveLength(0)
  }
)

it('advances at least one move when a task has already used its time budget', async () => {
  const nextFrame = jest.fn(presentation.createSourceFrameBuilder())

  jest.spyOn(presentation, 'createSourceFrameBuilder').mockReturnValue(nextFrame)

  let now = 0
  const clock = jest.spyOn(performance, 'now').mockImplementation(() => {
    now += 100

    return now
  })
  const { result } = await renderHook(() => usePreparedSourceFrames('one', ['e2e4', 'e7e5']))

  await act(() => mockScheduled.shift()!.work())
  expect(nextFrame).toHaveBeenCalledTimes(2)
  expect(result.current.status).toBe('loading')
  clock.mockRestore()
  await finish()
  expect(result.current.frames).toEqual(presentation.buildSourceFrames(['e2e4', 'e7e5']))
})

it('never exposes frames or pending work from a replaced board or changed line', async () => {
  const { result, rerender } = await renderHook(
    ({ id, line }: { id: string; line: string[] }) => usePreparedSourceFrames(id, line),
    { initialProps: { id: 'one', line: moves } }
  )
  const stale = mockScheduled.shift()!

  await rerender({ id: 'two', line: ['e2e4'] })
  await act(() => stale.work())
  expect(stale.cancel).toHaveBeenCalled()
  expect(result.current).toMatchObject({ status: 'loading', frames: null })
  await finish()
  expect(result.current.frames).toEqual(presentation.buildSourceFrames(['e2e4']))
  await rerender({ id: 'two', line: ['d2d4'] })
  expect(result.current.frames).toBeNull()
  await finish()
  expect(result.current.frames).toEqual(presentation.buildSourceFrames(['d2d4']))
})

it.each(['blur', 'background', 'unmount'] as const)(
  'cancels partial preparation on %s and restarts only for the active owner',
  async (cause) => {
    const { result, rerender, unmount } = await renderHook(() =>
      usePreparedSourceFrames('one', moves)
    )

    await act(() => mockScheduled.shift()!.work())

    const stale = mockScheduled.shift()!

    if (cause === 'blur') {
      mockFocused = false
      await rerender({})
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

    await act(() => stale.work())
    expect(stale.cancel).toHaveBeenCalled()
    expect(result.current.frames).toBeNull()

    if (cause === 'unmount') {
      return
    }

    mockFocused = true
    await rerender({})
    await finish()
    expect(result.current.frames).toEqual(presentation.buildSourceFrames(moves))
  }
)

it('keeps preparation failures explicit and can retry without changing the saved line', async () => {
  const builder = jest
    .spyOn(presentation, 'createSourceFrameBuilder')
    .mockImplementationOnce(() => {
      throw new Error('Preparation failed')
    })
  const { result } = await renderHook(() => usePreparedSourceFrames('one', ['e2e4']))

  await finish()
  expect(result.current).toMatchObject({ status: 'error', frames: null })
  await act(() => result.current.retry())
  expect(result.current.status).toBe('loading')
  await finish()
  expect(builder).toHaveBeenCalledTimes(2)
  expect(result.current.frames).toEqual(presentation.buildSourceFrames(['e2e4']))
})
