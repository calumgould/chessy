import { useContext } from 'react'

import { DatabaseContext } from '@/contexts/DatabaseContext'
import type { ChessConnection } from '@/types/database'

export const useDatabase = (): ChessConnection => {
  const connection = useContext(DatabaseContext)

  if (!connection) {
    throw new Error('DatabaseProvider must wrap database consumers')
  }

  return connection
}
