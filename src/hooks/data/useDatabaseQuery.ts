import { addDatabaseChangeListener } from 'expo-sqlite'
import { useCallback, useEffect, useState } from 'react'

import type { ChessConnection, ChessDatabase, LoadState } from '@/types/database'
import { asError } from '@/utils/data/asError'

import { useDatabase } from './useDatabase'

/** Native update events can precede COMMIT; read only after the synchronous transaction returns. */
export const useDatabaseQuery = <T>(read: (db: ChessDatabase) => T, tables: readonly string[]) => {
  const connection = useDatabase()

  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{
    connection: ChessConnection
    read: (db: ChessDatabase) => T
    attempt: number
    state: LoadState<T>
  }>()

  const retry = useCallback(() => setAttempt(value => value + 1), [])

  useEffect(() => {
    let disposed = false
    let queued = false

    const refresh = () => {
      if (disposed) {
        return
      }

      try {
        const data = read(connection.db)

        setResult({ connection, read, attempt, state: { status: 'ready', data, error: null } })
      } catch (error) {
        setResult({
          connection,
          read,
          attempt,
          state: { status: 'error', data: undefined, error: asError(error) },
        })
      }
    }
    const subscription = addDatabaseChangeListener(event => {
      if (
        event.databaseFilePath !== connection.databasePath ||
        !tables.includes(event.tableName) ||
        queued
      ) {
        return
      }

      queued = true
      queueMicrotask(() => {
        queued = false
        refresh()
      })
    })

    refresh()

    return () => {
      disposed = true
      subscription.remove()
    }
  }, [connection, read, tables, attempt])

  const state: LoadState<T> =
    result?.connection === connection && result.read === read && result.attempt === attempt
      ? result.state
      : { status: 'loading', data: undefined, error: null }

  return { ...state, retry }
}
