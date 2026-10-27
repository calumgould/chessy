import { useCallback, useContext, useState } from 'react'

import { NotificationContext } from '@/contexts/NotificationProvider'
import type { MutationResult } from '@/types/database'
import asError from '@/utils/errors/asError'
import getSaveErrorMessage from '@/utils/errors/getSaveErrorMessage'

const useDatabaseMutation = () => {
  const notify = useContext(NotificationContext)

  const [error, setError] = useState<string | null>(null)

  const clearError = useCallback(() => setError(null), [])

  const run = useCallback(
    <T>(command: () => T): MutationResult<T> => {
      try {
        const value = command()

        setError(null)

        return { ok: true, value }
      } catch (caught) {
        const cause = asError(caught)
        const message = getSaveErrorMessage(cause)

        setError(message)
        notify?.(message)

        return { ok: false, error: cause, message }
      }
    },
    [notify]
  )

  return { run, error, clearError }
}

export default useDatabaseMutation
