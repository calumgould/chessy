import type { ExpoSQLiteDatabase } from 'drizzle-orm/expo-sqlite'

import type * as schema from '@/data/schema'

export type ChessDatabase = ExpoSQLiteDatabase<typeof schema>

export type ChessConnection = { db: ChessDatabase; databasePath: string; close: () => void }

export type LoadState<T> =
  | { status: 'loading'; data: undefined; error: null }
  | { status: 'ready'; data: T; error: null }
  | { status: 'error'; data: undefined; error: Error }

export type MutationResult<T> =
  { ok: true; value: T } | { ok: false; error: Error; message: string }
