import { addDatabaseChangeListener } from 'expo-sqlite'
import { useCallback, useEffect, useState } from 'react'

import type { ChessConnection, ChessDatabase, LoadState } from '@/types/database'
import asError from '@/utils/errors/asError'
import scheduleAfterPaint from '@/utils/scheduleAfterPaint'

import useDatabase from './useDatabase'

type Query<T, Result> =
  | [
      read: (db: ChessDatabase) => T,
      tables: readonly string[],
      prepare: (data: T) => Generator<void, Result>,
    ]
  | [read: (db: ChessDatabase) => Result, tables: readonly string[], prepare?: undefined]

const useDatabaseQuery = <T, Prepared = T>(...[read, tables, prepare]: Query<T, Prepared>) => {
  const connection = useDatabase()

  const [attempt, setAttempt] = useState(0)
  const [result, setResult] = useState<{
    connection: ChessConnection
    read: typeof read
    attempt: number
    prepare: typeof prepare
    state: LoadState<Prepared>
  }>()

  const retry = useCallback(() => setAttempt((value) => value + 1), [])

  useEffect(() => {
    let disposed = false
    let queued = false

    let generation = 0
    let cancelWork: (() => void) | undefined

    const refresh = () => {
      if (disposed) {
        return
      }

      const current = ++generation
      cancelWork?.()
      let steps: Generator<void, Prepared> | undefined

      const chunk = () => {
        if (disposed || current !== generation) {
          return
        }

        try {
          if (!prepare) {
            const data = read(connection.db)

            setResult({
              connection,
              read,
              prepare,
              attempt,
              state: { status: 'ready', data, error: null },
            })

            return
          }

          steps ??= prepare(read(connection.db))
          const start = performance.now()
          let step = steps.next()

          while (!step.done && performance.now() - start < 8) {
            step = steps.next()
          }

          if (step.done) {
            setResult({
              connection,
              read,
              prepare,
              attempt,
              state: { status: 'ready', data: step.value, error: null },
            })
          } else {
            cancelWork = scheduleAfterPaint(chunk)
          }
        } catch (error) {
          setResult({
            connection,
            read,
            prepare,
            attempt,
            state: { status: 'error', data: undefined, error: asError(error) },
          })
        }
      }

      if (prepare) {
        cancelWork = scheduleAfterPaint(chunk)
      } else {
        chunk()
      }
    }

    const subscription = addDatabaseChangeListener((event) => {
      if (
        event.databaseFilePath !== connection.databasePath ||
        !tables.includes(event.tableName) ||
        queued
      ) {
        return
      }

      queued = true
      // Wait for the current save to finish before reading.
      queueMicrotask(() => {
        queued = false
        refresh()
      })
    })

    refresh()

    return () => {
      disposed = true
      cancelWork?.()
      subscription.remove()
    }
  }, [connection, read, tables, attempt, prepare])

  const state: LoadState<Prepared> =
    result?.connection === connection &&
    result.read === read &&
    result.attempt === attempt &&
    result.prepare === prepare
      ? result.state
      : { status: 'loading', data: undefined, error: null }

  return { ...state, retry }
}

export default useDatabaseQuery
