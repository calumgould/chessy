import createChessyError from '@/utils/errors/ChessyError'
import getSaveErrorMessage from '@/utils/errors/getSaveErrorMessage'

test('keeps corrective command messages', () => {
  expect(
    getSaveErrorMessage(
      createChessyError('command.invalid', 'PGN validation failed', {
        userMessage: 'Enter a valid PGN.',
      })
    )
  ).toBe('Enter a valid PGN.')
})

test.each([
  new Error('private SQLite details'),
  createChessyError('command.invalid', 'private validation details'),
  Object.assign(new Error('private details'), { userMessage: 'Not authored by Chessy' }),
  'private payload',
  null,
])('unknown failures use safe save guidance', (error) => {
  expect(getSaveErrorMessage(error)).toBe(
    'Could not save this change. Your last saved position is unchanged. Try again.'
  )
})
