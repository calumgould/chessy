import { useCallback } from 'react'

import { readGameReview } from '@/data/queries'
import type { ChessDatabase } from '@/types/database'

import { useDatabaseQuery } from './useDatabaseQuery'

const tables = ['game_reviews', 'boards', 'moves', 'game_metadata']

export const useGameReview = (boardId: string) => {
  const read = useCallback((db: ChessDatabase) => readGameReview(db, boardId), [boardId])

  return useDatabaseQuery(read, tables)
}
