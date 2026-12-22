import { useCallback, useEffect, useState } from 'react'

import openChessDatabase from '@/data/startup'
import type { ChessConnection, LoadState } from '@/types/database'
import asError from '@/utils/errors/asError'

const useDatabaseStartup = () => {
  const [attempt, setAttempt] = useState(0)
  const [state, setState] = useState<LoadState<ChessConnection>>({
    status: 'loading',
    data: undefined,
    error: null,
  })

  const retry = useCallback(() => {
    setState({ status: 'loading', data: undefined, error: null })
    setAttempt((value) => value + 1)
  }, [])

  useEffect(() => {
    let disposed = false
    let connection: ChessConnection | undefined

    const open = async () => {
      try {
        connection = await openChessDatabase()

        if (disposed) {
          connection.close()

          return
        }

        setState({ status: 'ready', data: connection, error: null })
      } catch (error) {
        if (!disposed) {
          setState({ status: 'error', data: undefined, error: asError(error) })
        }
      }
    }

    void open()

    return () => {
      disposed = true
      connection?.close()
    }
  }, [attempt])

  return { ...state, retry }
}

export default useDatabaseStartup
