import { act, cleanup, renderHook } from '@testing-library/react-native'
import { useLayoutEffect } from 'react'
import { AppState, type AppStateStatus } from 'react-native'

import useReviewPlayback from '@/hooks/chess/useReviewPlayback'

let mockFocused = true
let changeAppState: (state: AppStateStatus) => void

jest.mock('@react-navigation/native', () => ({ useIsFocused: () => mockFocused }))

beforeEach(() => {
  jest.useFakeTimers()
  jest.spyOn(global, 'setTimeout')
  jest.spyOn(global, 'clearTimeout')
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
  jest.useRealTimers()
})

it('starts only on demand, steps every 500 ms and pauses at the last move', async () => {
  const { result } = await renderHook(() => useReviewPlayback('game', 2))

  await act(() => jest.advanceTimersByTime(3000))
  expect(result.current.ply).toBe(0)
  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(499))
  expect(result.current.ply).toBe(0)
  await act(() => jest.advanceTimersByTime(1))
  expect(result.current.ply).toBe(1)
  await act(() => jest.advanceTimersByTime(500))
  expect(result.current).toMatchObject({ ply: 2, playing: false })
  expect(clearTimeout).toHaveBeenCalledWith(jest.mocked(setTimeout).mock.results.at(-1)?.value)
  await act(() => result.current.toggle())
  expect(result.current).toMatchObject({ ply: 0, playing: true })
})

it.each([250, 2000])('steps at the configured %i ms interval', async (intervalMs) => {
  const onStep = jest.fn()
  const { result } = await renderHook(() =>
    useReviewPlayback('game', 4, false, 0, onStep, intervalMs)
  )

  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(intervalMs - 1))
  expect(result.current.ply).toBe(0)
  await act(() => jest.advanceTimersByTime(1))
  expect(result.current.ply).toBe(1)
  expect(onStep).toHaveBeenCalledTimes(1)
})

it('waits for each committed ply before scheduling the next autoplay step', async () => {
  const onStep = jest.fn()
  const committedPlies: number[] = []
  const { result } = await renderHook(() => {
    const playback = useReviewPlayback('game', 4, false, 0, onStep, 250)

    useLayoutEffect(() => {
      committedPlies.push(playback.ply)
    }, [playback.ply])

    return playback
  })

  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(1100))
  expect(result.current.ply).toBe(1)
  expect(onStep).toHaveBeenCalledTimes(1)
  expect(committedPlies).toEqual([0, 1])
  await act(() => jest.advanceTimersByTime(249))
  expect(result.current.ply).toBe(1)
  await act(() => jest.advanceTimersByTime(1))
  expect(result.current.ply).toBe(2)
  expect(committedPlies).toEqual([0, 1, 2])
})

it('commits every ply in order during a full 250 ms playback', async () => {
  const onStep = jest.fn()
  const committedPlies: number[] = []
  const { result } = await renderHook(() => {
    const playback = useReviewPlayback('game', 120, false, 0, onStep, 250)

    useLayoutEffect(() => {
      committedPlies.push(playback.ply)
    }, [playback.ply])

    return playback
  })

  await act(() => result.current.toggle())

  for (let ply = 1; ply <= 120; ply++) {
    await act(() => jest.advanceTimersByTime(250))
    expect(result.current.ply).toBe(ply)
  }

  expect(committedPlies).toEqual(Array.from({ length: 121 }, (_, ply) => ply))
  expect(onStep.mock.calls.map(([event]) => event)).toEqual(
    Array.from({ length: 120 }, (_, from) => ({ from, to: from + 1, autoplay: true }))
  )

  expect(result.current.playing).toBe(false)

  await act(() => jest.advanceTimersByTime(1000))
  expect(onStep).toHaveBeenCalledTimes(120)
})

it('rejects duplicate queued callbacks and callbacks from replaced or unmounted timers', async () => {
  const onStep = jest.fn()
  const { result, rerender, unmount } = await renderHook(
    ({ intervalMs }: { intervalMs: number }) =>
      useReviewPlayback('game', 4, false, 0, onStep, intervalMs),
    { initialProps: { intervalMs: 250 } }
  )

  await act(() => result.current.toggle())

  const queued = jest.mocked(setTimeout).mock.calls.findLast(([, delay]) => delay === 250)![0]

  await act(() => {
    queued()
    queued()
    queued()
  })

  expect(result.current.ply).toBe(1)
  expect(onStep).toHaveBeenCalledTimes(1)

  const replaced = jest.mocked(setTimeout).mock.calls.findLast(([, delay]) => delay === 250)![0]

  await rerender({ intervalMs: 2000 })
  await act(() => replaced())
  expect(result.current.ply).toBe(1)
  expect(onStep).toHaveBeenCalledTimes(1)

  const unmounted = jest.mocked(setTimeout).mock.calls.findLast(([, delay]) => delay === 2000)![0]

  await unmount()
  await act(() => unmounted())
  expect(onStep).toHaveBeenCalledTimes(1)
})

it('uses the latest step callback without restarting the pending timer', async () => {
  const first = jest.fn()
  const latest = jest.fn()
  const { result, rerender } = await renderHook(
    ({ onStep }: { onStep: typeof first }) => useReviewPlayback('game', 4, false, 0, onStep, 250),
    { initialProps: { onStep: first } }
  )

  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(200))
  await rerender({ onStep: latest })
  await act(() => jest.advanceTimersByTime(50))
  expect(first).not.toHaveBeenCalled()
  expect(latest).toHaveBeenCalledWith({ from: 0, to: 1, autoplay: true })
})

it('replaces the timer on speed changes without moving or retaining the old cadence', async () => {
  const onStep = jest.fn()
  const { result, rerender } = await renderHook(
    ({ intervalMs }: { intervalMs: number }) =>
      useReviewPlayback('game', 4, false, 0, onStep, intervalMs),
    { initialProps: { intervalMs: 500 } }
  )

  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(400))
  await rerender({ intervalMs: 2000 })
  expect(result.current).toMatchObject({ ply: 0, playing: true })
  expect(onStep).not.toHaveBeenCalled()
  await act(() => jest.advanceTimersByTime(1999))
  expect(result.current.ply).toBe(0)
  await act(() => jest.advanceTimersByTime(1))
  expect(result.current.ply).toBe(1)
  await rerender({ intervalMs: 250 })
  expect(onStep).toHaveBeenCalledTimes(1)
  await act(() => jest.advanceTimersByTime(250))
  expect(result.current.ply).toBe(2)
  expect(onStep).toHaveBeenCalledTimes(2)
})

it('manual selection and explicit pause stop playback, and clamp source steps', async () => {
  const { result } = await renderHook(() => useReviewPlayback('game', 4))

  await act(() => result.current.toggle())
  await act(() => result.current.select(3))
  await act(() => jest.advanceTimersByTime(3000))
  expect(result.current).toMatchObject({ ply: 3, playing: false })
  await act(() => result.current.toggle())
  await act(() => result.current.pause())
  expect(result.current.playing).toBe(false)
  await act(() => result.current.select(99))
  expect(result.current.ply).toBe(4)
  await act(() => result.current.select(-1))
  expect(result.current.ply).toBe(0)
})

it('keeps every rapid manual step before the next render and clamps at both ends', async () => {
  const onStep = jest.fn()
  const { result } = await renderHook(() => useReviewPlayback('game', 4, false, 0, onStep))

  await act(() => {
    result.current.step(1)
    result.current.step(1)
    result.current.step(1)
  })

  expect(result.current.ply).toBe(3)
  expect(onStep.mock.calls.map(([event]) => event.to)).toEqual([1, 2, 3])
  await act(() => {
    result.current.step(1)
    result.current.step(1)
  })

  expect(result.current.ply).toBe(4)
  await act(() => {
    result.current.step(-1)
    result.current.step(-1)
    result.current.step(1)
    result.current.step(-1)
    result.current.step(-1)
    result.current.step(-1)
    result.current.step(-1)
  })

  expect(result.current).toMatchObject({ ply: 0, playing: false })
  expect(onStep.mock.calls.map(([event]) => event.to)).toEqual([1, 2, 3, 4, 3, 2, 3, 2, 1, 0])
})

it('pauses between autoplay moves and resumes from the same position', async () => {
  const onStep = jest.fn()
  const { result } = await renderHook(() => useReviewPlayback('game', 4, false, 0, onStep))

  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(750))
  expect(result.current).toMatchObject({ ply: 1, playing: true })
  await act(() => result.current.pause())
  await act(() => jest.advanceTimersByTime(3000))
  expect(result.current).toMatchObject({ ply: 1, playing: false })
  expect(onStep).toHaveBeenCalledTimes(1)
  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(500))
  expect(result.current).toMatchObject({ ply: 2, playing: true })
  expect(onStep).toHaveBeenCalledTimes(2)
})

it.each(['blur', 'background', 'inactive'] as const)(
  'pauses on %s and does not resume on return',
  async (cause) => {
    const { result, rerender } = await renderHook(() => useReviewPlayback('game', 4))

    await act(() => result.current.toggle())
    await act(() => jest.advanceTimersByTime(500))

    if (cause === 'blur') {
      mockFocused = false
      await rerender({})
    } else {
      await act(() => changeAppState(cause))
    }

    expect(result.current).toMatchObject({ ply: 1, playing: false })
    await act(() => result.current.toggle())
    await act(() => jest.advanceTimersByTime(3000))
    expect(result.current).toMatchObject({ ply: 1, playing: false })
    mockFocused = true
    await act(() => changeAppState('active'))
    await rerender({})
    await act(() => jest.advanceTimersByTime(3000))
    expect(result.current).toMatchObject({ ply: 1, playing: false })
    expect(clearTimeout).toHaveBeenCalledWith(jest.mocked(setTimeout).mock.results.at(-1)?.value)
  }
)

it('stays paused after batched inactive and active events until explicitly played', async () => {
  const { result } = await renderHook(() => useReviewPlayback('game', 4))

  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(500))
  await act(() => {
    changeAppState('inactive')
    changeAppState('active')
  })

  expect(result.current).toMatchObject({ ply: 1, playing: false })
  expect(clearTimeout).toHaveBeenCalledWith(jest.mocked(setTimeout).mock.results.at(-1)?.value)
  await act(() => jest.advanceTimersByTime(3000))
  expect(result.current).toMatchObject({ ply: 1, playing: false })
  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(500))
  expect(result.current).toMatchObject({ ply: 2, playing: true })
})

it('pauses while a summary covers the board and never resumes when it closes', async () => {
  const { result, rerender } = await renderHook(
    ({ blocked }: { blocked: boolean }) => useReviewPlayback('game', 4, blocked),
    { initialProps: { blocked: false } }
  )

  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(500))
  await rerender({ blocked: true })
  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(1500))
  expect(result.current).toMatchObject({ ply: 1, playing: false })
  await rerender({ blocked: false })
  await act(() => jest.advanceTimersByTime(1500))
  expect(result.current).toMatchObject({ ply: 1, playing: false })
})

it('starts a finished timeline at its saved cursor but keeps later browsing local', async () => {
  const { result, rerender } = await renderHook(
    ({ cursor }: { cursor: number }) => useReviewPlayback('finished', 4, false, cursor),
    { initialProps: { cursor: 4 } }
  )

  expect(result.current).toMatchObject({ ply: 4, playing: false })
  await act(() => result.current.select(1))
  await rerender({ cursor: 4 })
  expect(result.current.ply).toBe(1)
  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(500))
  expect(result.current.ply).toBe(2)
})

it('discards playback on source replacement and clears timers on unmount', async () => {
  const { result, rerender, unmount } = await renderHook(
    ({ source }: { source: string }) => useReviewPlayback(source, 4),
    { initialProps: { source: 'one' } }
  )

  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(500))
  await rerender({ source: 'two' })
  expect(result.current).toMatchObject({ ply: 0, playing: false })
  await act(() => jest.advanceTimersByTime(3000))
  expect(result.current.ply).toBe(0)
  await act(() => result.current.toggle())
  await unmount()
  expect(clearTimeout).toHaveBeenCalledWith(jest.mocked(setTimeout).mock.results.at(-1)?.value)
})

it('emits one explicit event per actual step, never on mount, restart, reset or blocked selection', async () => {
  const onStep = jest.fn()
  const { result, rerender } = await renderHook(
    ({ source, blocked }: { source: string; blocked: boolean }) =>
      useReviewPlayback(source, 3, blocked, 0, onStep),
    { initialProps: { source: 'one', blocked: false } }
  )

  expect(onStep).not.toHaveBeenCalled()
  await act(() => result.current.select(0))
  expect(onStep).not.toHaveBeenCalled()
  await act(() => result.current.select(1))
  expect(onStep).toHaveBeenLastCalledWith({ from: 0, to: 1, autoplay: false, jump: false })
  await act(() => result.current.select(3, true))
  expect(onStep).toHaveBeenLastCalledWith({ from: 1, to: 3, autoplay: false, jump: true })

  const count = onStep.mock.calls.length

  await act(() => result.current.toggle())
  expect(result.current.ply).toBe(0)
  expect(onStep).toHaveBeenCalledTimes(count)

  for (let ply = 1; ply <= 3; ply++) {
    await act(() => jest.advanceTimersByTime(500))
  }

  expect(onStep.mock.calls.slice(count).map(([event]) => event)).toEqual([
    { from: 0, to: 1, autoplay: true },
    { from: 1, to: 2, autoplay: true },
    { from: 2, to: 3, autoplay: true },
  ])

  await rerender({ source: 'two', blocked: true })
  await act(() => result.current.select(1))
  await act(() => result.current.toggle())
  await act(() => jest.advanceTimersByTime(1500))
  expect(onStep).toHaveBeenCalledTimes(count + 3)
  expect(result.current.ply).toBe(0)
})

it('animates only adjacent steps, not jumps, restart, source load or blocked transitions', async () => {
  const { result, rerender } = await renderHook(
    ({ source, blocked }: { source: string; blocked: boolean }) =>
      useReviewPlayback(source, 4, blocked, 4),
    { initialProps: { source: 'one', blocked: false } }
  )

  expect(result.current.animateMoves).toBe(false)
  await act(() => result.current.select(0, true))
  expect(result.current.animateMoves).toBe(false)
  await act(() => result.current.step(1))
  expect(result.current.animateMoves).toBe(true)
  await act(() => result.current.step(-1))
  expect(result.current.animateMoves).toBe(true)
  await act(() => result.current.select(1, true))
  expect(result.current.animateMoves).toBe(false)
  await act(() => result.current.select(4))
  expect(result.current.animateMoves).toBe(false)
  await act(() => result.current.toggle())
  expect(result.current).toMatchObject({ ply: 0, animateMoves: false })
  await act(() => jest.advanceTimersByTime(500))
  expect(result.current).toMatchObject({ ply: 1, animateMoves: true })
  await rerender({ source: 'one', blocked: true })
  expect(result.current.animateMoves).toBe(false)
  await rerender({ source: 'one', blocked: false })
  expect(result.current.animateMoves).toBe(false)
  await act(() => result.current.step(1))
  await rerender({ source: 'two', blocked: false })
  expect(result.current).toMatchObject({ ply: 4, animateMoves: false })
})

it('snaps a restart even for a one-ply game', async () => {
  const { result } = await renderHook(() => useReviewPlayback('one', 1, false, 1))

  await act(() => result.current.toggle())
  expect(result.current).toMatchObject({ ply: 0, animateMoves: false })
  await act(() => jest.advanceTimersByTime(500))
  expect(result.current).toMatchObject({ ply: 1, animateMoves: true })
})

it('rejects stale selection and timer callbacks after source, blur and batched background changes', async () => {
  const onStep = jest.fn()
  const { result, rerender } = await renderHook(
    ({ source }: { source: string }) => useReviewPlayback(source, 4, false, 0, onStep),
    { initialProps: { source: 'one' } }
  )
  const staleSelect = result.current.select

  await act(() => result.current.toggle())
  await act(() => {
    changeAppState('inactive')
    jest.advanceTimersByTime(500)
    changeAppState('active')
    jest.advanceTimersByTime(500)
  })

  expect(onStep).not.toHaveBeenCalled()
  await rerender({ source: 'two' })
  await act(() => staleSelect(1))
  expect(result.current.ply).toBe(0)
  expect(onStep).not.toHaveBeenCalled()
  mockFocused = false
  await rerender({ source: 'two' })
  await act(() => result.current.select(1))
  expect(onStep).not.toHaveBeenCalled()
})
