import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { cleanup, renderHook } from '@testing-library/react-native'

import type { ReviewDisplayProgress } from '@/types/games'

import useGameReviewSummary from '../useGameReviewSummary'

let mockFocused = true
const mockNavigation = { setOptions: jest.fn() }

jest.mock('@react-navigation/native', () => ({
  useIsFocused: () => mockFocused,
  useNavigation: () => mockNavigation,
}))

jest.mock('@/hooks/theme/useAppTheme', () => ({
  __esModule: true,
  default: () => ({ colors: { primary: 'blue' } }),
}))

jest.mock('@/components/common/IconButton', () => ({ __esModule: true, default: () => null }))
jest.mock('@/components/common/VectorIcon', () => ({ __esModule: true, default: () => null }))

beforeEach(() => {
  mockFocused = true
  mockNavigation.setOptions.mockClear()
})

afterEach(async () => {
  await cleanup()
})

it('waits for focus and completion, then presents once per evidence identity', async () => {
  const present = jest.fn()
  const pause = jest.fn()
  const { rerender } = await renderHook(
    ({
      evidenceKey,
      progress,
    }: {
      evidenceKey: string | null
      progress: ReviewDisplayProgress | null
    }) => {
      const summary = useGameReviewSummary({ evidenceKey, progress, summaryOpen: false, pause })

      summary.sheet.current = { present } as unknown as BottomSheetModal
    },
    { initialProps: { evidenceKey: 'review-a', progress: { ratio: 0, ply: 0 } } }
  )

  expect(present).not.toHaveBeenCalled()
  mockFocused = false
  await rerender({ evidenceKey: 'review-a', progress: null })
  expect(present).not.toHaveBeenCalled()
  mockFocused = true
  await rerender({ evidenceKey: 'review-a', progress: null })
  expect(pause).toHaveBeenCalledTimes(1)
  expect(present).toHaveBeenCalledTimes(1)
  await rerender({ evidenceKey: 'review-a', progress: null })
  expect(present).toHaveBeenCalledTimes(1)
  await rerender({ evidenceKey: 'review-b', progress: null })
  expect(present).toHaveBeenCalledTimes(2)
})

it.each(['blur', 'unavailable', 'progress'] as const)(
  'dismisses an open summary on %s',
  async cause => {
    const dismiss = jest.fn()
    const pause = jest.fn()
    const { rerender } = await renderHook(
      ({
        evidenceKey,
        progress,
      }: {
        evidenceKey: string | null
        progress: ReviewDisplayProgress | null
      }) => {
        const summary = useGameReviewSummary({ evidenceKey, progress, summaryOpen: true, pause })

        summary.sheet.current = { present: jest.fn(), dismiss } as unknown as BottomSheetModal
      },
      { initialProps: { evidenceKey: 'review-a' as string | null, progress: null } }
    )

    mockFocused = cause !== 'blur'
    await rerender({
      evidenceKey: cause === 'unavailable' ? null : 'review-a',
      progress: cause === 'progress' ? { ratio: 0, ply: 0 } : null,
    })

    expect(dismiss).toHaveBeenCalledTimes(1)
  }
)
