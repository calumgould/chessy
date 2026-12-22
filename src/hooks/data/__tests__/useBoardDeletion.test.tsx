import { act, cleanup, renderHook } from '@testing-library/react-native'

import useBoardDeletion from '@/hooks/data/useBoardDeletion'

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
})

afterEach(async () => {
  await cleanup()
})

it('hides before the scheduled write, submits once and stays hidden until the query confirms removal', async () => {
  const commit = jest.fn().mockReturnValue(true)
  const { result, rerender } = await renderHook(
    ({ boards }: { boards: { id: string }[] | undefined }) => useBoardDeletion(boards, commit),
    { initialProps: { boards: [{ id: 'one' }, { id: 'two' }] } }
  )

  await act(() => {
    result.current.remove('one')
    result.current.remove('one')
  })
  expect(result.current.hiddenIds).toEqual(['one'])
  expect(commit).not.toHaveBeenCalled()
  expect(mockScheduled).toHaveLength(1)
  await act(() => {
    mockScheduled[0].work()
    mockScheduled[0].work()
  })
  expect(commit).toHaveBeenCalledTimes(1)
  expect(commit).toHaveBeenCalledWith('one')
  await rerender({ boards: undefined })
  expect(result.current.hiddenIds).toEqual(['one'])
  await rerender({ boards: [{ id: 'one' }, { id: 'two' }] })
  await act(() => result.current.remove('one'))
  expect(mockScheduled).toHaveLength(1)
  expect(result.current.hiddenIds).toEqual(['one'])
  await rerender({ boards: [{ id: 'two' }] })
  expect(result.current.hiddenIds).toEqual([])
})

it('restores a failed deletion for retry without restoring other pending deletions', async () => {
  const commit = jest.fn().mockReturnValueOnce(false).mockReturnValue(true)
  const boards = [{ id: 'one' }, { id: 'two' }]
  const { result } = await renderHook(() => useBoardDeletion(boards, commit))

  await act(() => {
    result.current.remove('one')
    result.current.remove('two')
  })
  expect(result.current.hiddenIds).toEqual(['one', 'two'])
  await act(() => mockScheduled[0].work())
  expect(result.current.hiddenIds).toEqual(['two'])
  await act(() => result.current.remove('one'))
  expect(mockScheduled).toHaveLength(3)
  await act(() => {
    mockScheduled[1].work()
    mockScheduled[2].work()
  })
  expect(result.current.hiddenIds).toEqual(['two', 'one'])
  expect(commit).toHaveBeenCalledTimes(3)
})

it.each([true, false])(
  'commits accepted deletion once after unmount (success: %s)',
  async (success) => {
    const commit = jest.fn().mockReturnValue(success)
    const boards = [{ id: 'one' }]
    const { result, unmount } = await renderHook(() => useBoardDeletion(boards, commit))

    await act(() => result.current.remove('one'))
    await unmount()
    expect(mockScheduled[0].cancel).not.toHaveBeenCalled()
    await act(() => {
      mockScheduled[0].work()
      mockScheduled[0].work()
    })
    expect(commit).toHaveBeenCalledTimes(1)
    expect(commit).toHaveBeenCalledWith('one')
  }
)
