import { useCallback } from 'react'

import { readGameMetadata } from '@/data/queries'
import type { ChessDatabase } from '@/types/database'

import { useDatabaseQuery } from './useDatabaseQuery'

const tables = ['game_metadata']

export const useGameMetadata = (boardId: string) => {
  const read = useCallback((db: ChessDatabase) => readGameMetadata(db, boardId), [boardId])

  return useDatabaseQuery(read, tables)
}
