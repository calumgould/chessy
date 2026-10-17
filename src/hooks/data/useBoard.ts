import { useCallback } from 'react'

import { readBoard } from '@/data/queries'
import type { ChessDatabase } from '@/types/database'

import { useDatabaseQuery } from './useDatabaseQuery'

const tables = ['boards', 'moves', 'game_metadata']

export const useBoard = (boardId: string) => {
  const read = useCallback((db: ChessDatabase) => readBoard(db, boardId), [boardId])

  return useDatabaseQuery(read, tables)
}
