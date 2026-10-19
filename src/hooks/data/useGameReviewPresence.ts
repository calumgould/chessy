import { useCallback } from 'react'

import { readGameReviewPresence } from '@/data/queries'
import type { ChessDatabase } from '@/types/database'

import useDatabaseQuery from './useDatabaseQuery'

const tables = ['game_reviews']

const useGameReviewPresence = (boardId: string) => {
  const read = useCallback((db: ChessDatabase) => readGameReviewPresence(db, boardId), [boardId])

  return useDatabaseQuery(read, tables)
}

export default useGameReviewPresence
