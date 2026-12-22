import { drizzle } from 'drizzle-orm/expo-sqlite'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'
import { openDatabaseSync } from 'expo-sqlite'

import type { ChessConnection } from '@/types/database'

import migrations from '../../drizzle/migrations'

import { readSettingsRow } from './queries'
import * as schema from './schema'

const openChessDatabase = async (): Promise<ChessConnection> => {
  const sqlite = openDatabaseSync('chessy-relational.db', {
    enableChangeListener: true,
    useNewConnection: true,
  })

  try {
    const main = sqlite
      .getAllSync<{ name: string; file: string }>('PRAGMA database_list')
      .find((database) => database.name === 'main')

    if (!main?.file?.trim()) {
      throw new Error('Database file identity is missing')
    }

    sqlite.execSync('PRAGMA journal_mode = WAL; PRAGMA foreign_keys = ON;')

    const db = drizzle(sqlite, { schema })

    await migrate(db, migrations)
    readSettingsRow(db)

    return { db, databasePath: main.file, close: () => sqlite.closeSync() }
  } catch (error) {
    sqlite.closeSync()
    throw error
  }
}

export default openChessDatabase
