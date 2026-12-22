import createChessyError, { isChessyError } from '@/utils/errors/ChessyError'

test('creates a real error with separate diagnostic and safe copy and a cause', () => {
  const cause = new Error('Invalid history')
  const error = createChessyError('command.invalid', 'Review validation failed', {
    userMessage: 'Run a new review.',
    cause,
  })

  expect(error).toBeInstanceOf(Error)
  expect(error).toMatchObject({
    name: 'ChessyError',
    code: 'command.invalid',
    message: 'Review validation failed',
    userMessage: 'Run a new review.',
    cause,
  })

  expect(error.stack).toEqual(expect.any(String))
  expect(isChessyError(error)).toBe(true)
})

test.each(['command.invalid', 'command.missing', 'command.stale'] as const)(
  'recognizes %s without user copy',
  (code) => expect(isChessyError(createChessyError(code, 'Diagnostic'))).toBe(true)
)

test.each([
  null,
  'failure',
  new Error('Library error'),
  { name: 'ChessyError', code: 'command.invalid', message: 'Not an Error' },
  Object.assign(new Error(), { name: 'ChessyError', code: 'future.code' }),
  Object.assign(new Error(), { name: 'ChessyError', code: 'command.invalid', userMessage: 1 }),
])('rejects non-Chessy and malformed errors', (error) => {
  expect(isChessyError(error)).toBe(false)
})
