import { drizzle } from 'drizzle-orm/expo-sqlite'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'
import { openDatabaseSync } from 'expo-sqlite'

import type { ChessConnection } from '@/types/database'

import migrations from '../../drizzle/migrations'

import { readSettingsRow } from './queries'
import * as schema from './schema'

export const openChessDatabase = async (): Promise<ChessConnection> => {
  const sqlite = openDatabaseSync('chessy-relational.db', {
    enableChangeListener: true,
    useNewConnection: true,
  })

  try {
    sqlite.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')

    const db = drizzle(sqlite, { schema })

    await migrate(db, migrations)
    readSettingsRow(db)

    return { db, databasePath: sqlite.databasePath, close: () => sqlite.closeSync() }
  } catch (error) {
    sqlite.closeSync()
    throw error
  }
}
