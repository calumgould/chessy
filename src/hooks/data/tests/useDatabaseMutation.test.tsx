import { act, renderHook } from '@testing-library/react-native'
import type { ReactNode } from 'react'

import { NotificationContext } from '@/contexts/NotificationProvider'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import createChessyError from '@/utils/errors/ChessyError'

test('notifies once per failed attempt, including identical retries, but not rerenders or success', async () => {
  const notify = jest.fn()
  const wrapper = ({ children }: { children: ReactNode }) => (
    <NotificationContext.Provider value={notify}>{children}</NotificationContext.Provider>
  )
  const { result, rerender } = await renderHook(() => useDatabaseMutation(), { wrapper })
  const failure = createChessyError('command.invalid', 'Enter a valid PGN.', {
    userMessage: 'Enter a valid PGN.',
  })
  const fail = () => {
    throw failure
  }

  await act(() => {
    expect(result.current.run(fail)).toEqual({
      ok: false,
      error: failure,
      message: failure.message,
    })
  })

  await rerender({})
  expect(notify).toHaveBeenCalledTimes(1)

  await act(() => {
    result.current.clearError()
    result.current.run(fail)
  })

  expect(notify).toHaveBeenCalledTimes(2)
  expect(notify).toHaveBeenLastCalledWith('Enter a valid PGN.')

  await act(() => {
    expect(result.current.run(() => 42)).toEqual({ ok: true, value: 42 })
  })

  expect(result.current.error).toBeNull()
  expect(notify).toHaveBeenCalledTimes(2)
})
