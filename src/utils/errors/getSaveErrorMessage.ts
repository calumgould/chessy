import { isChessyError } from '@/utils/errors/ChessyError'

const getSaveErrorMessage = (error: unknown): string =>
  (isChessyError(error) && error.userMessage) ||
  'Could not save this change. Your last saved position is unchanged. Try again.'

export default getSaveErrorMessage
