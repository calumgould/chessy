import { useCallback, useState } from 'react'

import type { MutationResult } from '@/types/database'
import { asError } from '@/utils/data/asError'
import { CommandError } from '@/utils/data/CommandError'

/** A failed command leaves SQLite at its last commit. Retry the user's action, not a save buffer. */
export const useDatabaseMutation = () => {
  const [error, setError] = useState<string | null>(null)
  const clearError = useCallback(() => setError(null), [])
  const run = useCallback(<T>(command: () => T): MutationResult<T> => {
    try {
      const value = command()

      setError(null)
      return { ok: true, value }
    } catch (caught) {
      const cause = asError(caught)
      const message =
        cause instanceof CommandError
          ? cause.message
          : 'Could not save this change. Your last saved position is unchanged. Try again.'

      setError(message)
      return { ok: false, error: cause, message }
    }
  }, [])

  return { run, error, clearError }
}
