export type ChessyErrorCode = 'command.invalid' | 'command.missing' | 'command.stale'

export type ChessyError = Error & {
  readonly name: 'ChessyError'
  readonly code: ChessyErrorCode
  readonly userMessage?: string
}

const createChessyError = (
  code: ChessyErrorCode,
  message: string,
  options: { userMessage?: string; cause?: unknown } = {}
): ChessyError =>
  Object.assign(new Error(message, { cause: options.cause }), {
    name: 'ChessyError' as const,
    code,
    ...(options.userMessage === undefined ? {} : { userMessage: options.userMessage }),
  })

export const isChessyError = (error: unknown): error is ChessyError =>
  error instanceof Error &&
  error.name === 'ChessyError' &&
  'code' in error &&
  (error.code === 'command.invalid' ||
    error.code === 'command.missing' ||
    error.code === 'command.stale') &&
  (!('userMessage' in error) ||
    error.userMessage === undefined ||
    typeof error.userMessage === 'string')

export default createChessyError
