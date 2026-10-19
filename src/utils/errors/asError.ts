const asError = (error: unknown): Error =>
  error instanceof Error ? error : new Error('An unexpected error occurred', { cause: error })

export default asError
