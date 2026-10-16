import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

import type { SQLiteDatabase } from 'expo-sqlite'

/** Runs the installed Expo adapter against Node SQLite and tracks native statement ownership. */
export const createExpoClient = () => {
  const native = new DatabaseSync(':memory:')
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

  return { native, client, sqlite: client as unknown as SQLiteDatabase, statements }
}
