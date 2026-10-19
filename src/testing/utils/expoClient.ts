import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

import { drizzle } from 'drizzle-orm/expo-sqlite'
import type { SQLiteDatabase } from 'expo-sqlite'

import * as schema from '@/data/schema'

const createExpoClient = () => {
  const native = new DatabaseSync(':memory:')

  native.exec('PRAGMA foreign_keys = ON')

  const statements: { sql: string; finalizeSync: jest.Mock }[] = []

  const client = {
    databasePath: '/var/mobile/SQLite/chessy-relational.db',
    execSync: (sql: string) => native.exec(sql),
    getAllSync: jest.fn(() => [
      { seq: 0, name: 'main', file: '/private/var/mobile/SQLite/chessy-relational.db' },
    ]),
    closeSync: jest.fn(() => native.close()),
    prepareSync: (sql: string) => {
      const statement = native.prepare(sql)

      let finalized = false

      const finalizeSync = jest.fn(() => {
        if (finalized) {
          throw new Error('Statement finalized twice')
        }

        finalized = true
      })
      const execute = (params: SQLInputValue[], raw: boolean) => {
        if (finalized) {
          throw new Error('Statement is finalized')
        }

        statement.setReturnArrays(raw)

        if (statement.columns().length) {
          const rows = statement.all(...params)

          return { getAllSync: () => rows, getFirstSync: () => rows[0] ?? null }
        }

        const result = statement.run(...params)

        return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) }
      }

      statements.push({ sql, finalizeSync })

      return {
        executeSync: (params: SQLInputValue[]) => execute(params, false),
        executeForRawResultSync: (params: SQLInputValue[]) => execute(params, true),
        finalizeSync,
      }
    },
  }

  const sqlite = client as unknown as SQLiteDatabase
  const db = drizzle(sqlite, { schema })

  return { native, client, sqlite, db, statements }
}

export default createExpoClient
