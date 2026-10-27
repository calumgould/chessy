import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import useReviewNavigation from '@/hooks/navigation/useReviewNavigation'

const mockNavigate = jest.fn()
let mockTab = 'Boards'

jest.mock('@react-navigation/native', () => ({
  useNavigation: () => ({
    navigate: mockNavigate,
    getRootState: () => ({ index: 0, routes: [{ name: mockTab }] }),
  }),
}))

let changeAppState: (state: AppStateStatus) => void

beforeEach(() => {
  mockTab = 'Boards'
  AppState.currentState = 'active'
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    changeAppState = state => {
      AppState.currentState = state
      listener(state)
    }

    return { remove: jest.fn() }
  })
})

afterEach(async () => {
  await cleanup()
  jest.restoreAllMocks()
  mockNavigate.mockReset()
})

const appeared = (hook: ReturnType<typeof useReviewNavigation>, closing = false) =>
  hook.reviewListeners.transitionEnd?.({
    type: 'transitionEnd',
    target: 'Review-tab',
    data: { closing },
  })

it('waits for the Review tab to appear and consumes each entry once with a fresh intent', async () => {
  const now = jest.spyOn(Date, 'now').mockReturnValue(10)
  const { result } = await renderHook(() => useReviewNavigation(() => true))

  await act(() => result.current.openReview('game'))
  expect(mockNavigate.mock.calls).toEqual([['Review']])
  await act(() => appeared(result.current))
  mockTab = 'Review'
  await act(() => appeared(result.current, true))
  expect(mockNavigate).toHaveBeenCalledTimes(1)
  await act(() => appeared(result.current))
  expect(mockNavigate).toHaveBeenLastCalledWith('Review', {
    screen: 'GameReview',
    params: { boardId: 'game', entryIntent: '10' },
    initial: false,
  })

  await act(() => appeared(result.current))
  expect(mockNavigate).toHaveBeenCalledTimes(2)
  now.mockReturnValue(20)
  await act(() => result.current.openReview('game'))
  expect(mockNavigate).toHaveBeenLastCalledWith('Review', {
    screen: 'GameReview',
    params: { boardId: 'game', entryIntent: '20' },
    initial: false,
  })
})

it.each(['eligibility', 'blur', 'background'])(
  'cancels deferred review entry after losing %s',
  async change => {
    const { result, rerender } = await renderHook(
      ({ allowed }: { allowed: boolean }) =>
        useReviewNavigation(boardId => allowed && boardId === 'game'),
      { initialProps: { allowed: true } }
    )

    await act(() => result.current.openReview('game'))

    if (change === 'eligibility') {
      await rerender({ allowed: false })
    } else if (change === 'blur') {
      await act(() => result.current.reviewListeners.blur?.({ type: 'blur', target: 'Review-tab' }))
    } else {
      await act(() => changeAppState('background'))
      await act(() => changeAppState('active'))
    }

    mockTab = 'Review'
    await act(() => appeared(result.current))
    await act(() => appeared(result.current))
    expect(mockNavigate.mock.calls).toEqual([['Review']])
  }
)

it('rejects new entries while unavailable or in the background', async () => {
  const { result, rerender } = await renderHook(
    ({ allowed }: { allowed: boolean }) => useReviewNavigation(() => allowed),
    { initialProps: { allowed: false } }
  )

  await act(() => result.current.openReview('game'))
  await rerender({ allowed: true })
  await act(() => changeAppState('background'))
  await act(() => result.current.openReview('game'))
  expect(mockNavigate).not.toHaveBeenCalled()
})
