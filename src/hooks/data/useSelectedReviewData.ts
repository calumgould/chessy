import { useCallback } from 'react'

import { prepareSelectedReviewData, readSelectedReviewSnapshot } from '@/data/queries'
import type { ChessDatabase } from '@/types/database'

import useDatabaseQuery from './useDatabaseQuery'

const tables = ['boards', 'moves', 'settings', 'game_metadata', 'game_reviews']

const useSelectedReviewData = (boardId: string) => {
  const read = useCallback(
    (db: ChessDatabase) => readSelectedReviewSnapshot(db, boardId),
    [boardId]
  )

  return useDatabaseQuery(read, tables, prepareSelectedReviewData)
}

export default useSelectedReviewData
