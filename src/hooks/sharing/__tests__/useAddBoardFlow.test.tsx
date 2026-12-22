import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { act, cleanup, renderHook } from '@testing-library/react-native'
import { AppState, type AppStateStatus } from 'react-native'

import useAddBoardFlow from '@/hooks/sharing/useAddBoardFlow'
import type { ReviewGameSummary } from '@/types/games'

const game: ReviewGameSummary = {
  id: 'game',
  name: 'Finished game',
  whitePlayer: null,
  blackPlayer: null,
  resignedSide: null,
  checkmateConfirmed: false,
  cursor: 1,
  orientation: 'white',
  createdAt: 1,
  updatedAt: 1,
  currentFen: '8/8/8/8/8/8/4k3/6K1 w - - 0 1',
  finalFen: '8/8/8/8/8/8/4k3/6K1 w - - 0 1',
  lastMoveSan: 'Kg1',
  completed: true,
  gameStatus: { finished: true, result: '1/2-1/2', reason: 'insufficient-material' },
  imported: false,
  moveCount: 1,
  hasReview: false,
}
const openReview = jest.fn()
const defaults = {
  ready: true,
  openBoard: jest.fn(),
  openReview,
  reviewGames: [game],
  reviewsReady: true,
}
const modal = () => ({ present: jest.fn(), dismiss: jest.fn() })
let changeAppState: (state: AppStateStatus) => void

beforeEach(() => {
  AppState.currentState = 'active'
  jest.spyOn(AppState, 'addEventListener').mockImplementation((_event, listener) => {
    changeAppState = (state) => {
      AppState.currentState = state
      listener(state)
    }

    return { remove: jest.fn() }
  })
})

afterEach(async () => {
  await cleanup()
  jest.restoreAllMocks()
  jest.clearAllMocks()
})

const setup = async () => {
  const hook = await renderHook(
    (props: Parameters<typeof useAddBoardFlow>[0]) => useAddBoardFlow(props),
    { initialProps: defaults }
  )
  const add = modal()
  const picker = modal()
  const importSheet = modal()

  Object.assign(hook.result.current.addSheetProps.ref!, {
    current: add as unknown as BottomSheetModal,
  })

  Object.assign(hook.result.current.reviewSheetProps.ref!, {
    current: picker as unknown as BottomSheetModal,
  })

  Object.assign(hook.result.current.importSheetProps.ref!, {
    current: importSheet as unknown as BottomSheetModal,
  })

  await act(() => hook.result.current.openAdd())

  return { ...hook, add, picker, importSheet }
}

it('advances only on actual dismissals, closes after presentation, and navigates once', async () => {
  const { result, add, picker } = await setup()

  expect(add.present).toHaveBeenCalledTimes(1)
  await act(() => {
    result.current.addSheetProps.onSelected('review')
    result.current.addSheetProps.onSelected('import')
  })

  expect(add.dismiss).not.toHaveBeenCalled()
  await act(() => result.current.addSheetProps.onPresentedChange(true))
  expect(add.dismiss).toHaveBeenCalledTimes(1)
  await act(() => result.current.addSheetProps.onPresentedChange(false))
  expect(picker.present).not.toHaveBeenCalled()
  await act(() => result.current.addSheetProps.onDismiss())
  expect(picker.present).toHaveBeenCalledTimes(1)
  await act(() => result.current.addSheetProps.onDismiss())
  await act(() => result.current.reviewSheetProps.onSelect(game.id))
  expect(picker.dismiss).not.toHaveBeenCalled()
  await act(() => result.current.reviewSheetProps.onPresentedChange(true))
  await act(() => {
    result.current.reviewSheetProps.onSelect(game.id)
    result.current.reviewSheetProps.onSelect(game.id)
  })

  expect(picker.dismiss).toHaveBeenCalledTimes(1)
  await act(() => result.current.reviewSheetProps.onPresentedChange(false))
  expect(openReview).not.toHaveBeenCalled()
  await act(() => result.current.reviewSheetProps.onDismiss())
  await act(() => result.current.reviewSheetProps.onDismiss())
  expect(openReview.mock.calls).toEqual([[game.id]])
})

it.each(['removed', 'unavailable', 'not ready', 'background', 'cancel'])(
  'does not navigate after %s while the picker closes',
  async (change) => {
    const { result, rerender, picker } = await setup()

    await act(() => result.current.addSheetProps.onSelected('review'))
    await act(() => result.current.addSheetProps.onDismiss())
    await act(() => result.current.reviewSheetProps.onPresentedChange(true))
    await act(() => result.current.reviewSheetProps.onSelect('stale'))
    expect(picker.dismiss).not.toHaveBeenCalled()

    if (change !== 'cancel') {
      await act(() => result.current.reviewSheetProps.onSelect(game.id))
    }

    if (change === 'removed') {
      await rerender({ ...defaults, reviewGames: [] })
    } else if (change === 'unavailable') {
      await rerender({ ...defaults, reviewsReady: false })
    } else if (change === 'not ready') {
      await rerender({ ...defaults, ready: false })
    } else if (change === 'background') {
      await act(() => changeAppState('background'))
      await act(() => changeAppState('active'))
    }

    await act(() => result.current.reviewSheetProps.onDismiss())
    expect(openReview).not.toHaveBeenCalled()
  }
)

it.each(['import', 'review'] as const)(
  'waits for readiness and foreground before presenting %s',
  async (destination) => {
    const { result, rerender, picker, importSheet } = await setup()
    const next = destination === 'import' ? importSheet : picker

    await act(() => result.current.addSheetProps.onSelected(destination))
    await rerender({ ...defaults, ready: false })
    await act(() => result.current.addSheetProps.onDismiss())
    expect(next.present).not.toHaveBeenCalled()
    await act(() => changeAppState('background'))
    await rerender(defaults)
    expect(next.present).not.toHaveBeenCalled()
    await act(() => changeAppState('active'))
    expect(next.present).toHaveBeenCalledTimes(1)
  }
)

it('only disables review for verified empty data and preserves the picker retry path', async () => {
  const retry = jest.fn()
  const { result, rerender } = await renderHook(
    (props: Parameters<typeof useAddBoardFlow>[0]) => useAddBoardFlow(props),
    { initialProps: { ...defaults, reviewGames: [] } }
  )

  expect(result.current.addSheetProps.reviewUnavailable).toBe(true)
  await rerender({ ...defaults, reviewGames: [], reviewsReady: false, retryReviews: undefined })
  expect(result.current.addSheetProps.reviewUnavailable).toBe(false)
  expect(result.current.reviewSheetProps.loading).toBe(true)
  await rerender({ ...defaults, reviewGames: [], reviewsReady: false, retryReviews: retry })
  expect(result.current.addSheetProps.reviewUnavailable).toBe(false)
  expect(result.current.reviewSheetProps.retry).toBe(retry)
})
