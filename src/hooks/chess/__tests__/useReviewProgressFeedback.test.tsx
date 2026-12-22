import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import useReviewProgressFeedback from '@/hooks/chess/useReviewProgressFeedback'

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

it('emits once for adjacent reviewed moves using prepared SAN, not on mount, jumps or repeats', async () => {
  const onFeedback = jest.fn()
  const moves = ['e2e4', 'd7d5', 'e4d5']
  const { rerender } = await renderHook(
    ({ ply, san }: { ply: number; san: string }) =>
      useReviewProgressFeedback('game', moves, ply, san, onFeedback),
    { initialProps: { ply: 0, san: 'Start' } }
  )

  expect(onFeedback).not.toHaveBeenCalled()
  await rerender({ ply: 1, san: 'e4' })
  expect(onFeedback).toHaveBeenLastCalledWith({ sound: 'move', haptic: true })
  await rerender({ ply: 1, san: 'e4' })
  expect(onFeedback).toHaveBeenCalledTimes(1)
  await rerender({ ply: 3, san: 'exd5' })
  expect(onFeedback).toHaveBeenCalledTimes(1)
  await rerender({ ply: 2, san: 'd5' })
  await rerender({ ply: 3, san: 'exd5' })
  expect(onFeedback).toHaveBeenLastCalledWith({ sound: 'capture', haptic: true })
  expect(onFeedback).toHaveBeenCalledTimes(2)
})

it('resets the baseline on source changes, blur and background without replaying feedback', async () => {
  const onFeedback = jest.fn()
  const moves = ['e2e4', 'e7e5', 'g1f3']
  const { rerender } = await renderHook(
    ({ source, ply }: { source: string; ply: number }) =>
      useReviewProgressFeedback(source, moves, ply, 'e4', onFeedback),
    { initialProps: { source: 'first', ply: 0 } }
  )

  await rerender({ source: 'second', ply: 1 })
  mockFocused = false
  await rerender({ source: 'second', ply: 2 })
  mockFocused = true
  await rerender({ source: 'second', ply: 2 })
  expect(onFeedback).not.toHaveBeenCalled()

  await act(() => {
    AppState.currentState = 'background'
    changeAppState('background')
  })
  await rerender({ source: 'second', ply: 3 })
  await act(() => {
    AppState.currentState = 'active'
    changeAppState('active')
  })
  await rerender({ source: 'second', ply: 3 })
  expect(onFeedback).not.toHaveBeenCalled()
})
