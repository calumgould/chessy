export class CommandError extends Error {
  constructor(
    public readonly code: 'invalid' | 'missing' | 'stale',
    message: string
  ) {
    super(message)
    this.name = 'CommandError'
  }
}
