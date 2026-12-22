import asError from '@/utils/errors/asError'
import createChessyError from '@/utils/errors/ChessyError'

test.each([new Error('Library error'), createChessyError('command.missing', 'Missing board')])(
  'preserves existing error identity',
  (error) => expect(asError(error)).toBe(error)
)

test.each(['private payload', { detail: 'private payload' }, null, undefined])(
  'wraps non-errors with their original cause',
  (cause) => {
    const error = asError(cause)

    expect(error).toBeInstanceOf(Error)
    expect(error.message).toBe('An unexpected error occurred')
    expect(error.cause).toBe(cause)
  }
)
