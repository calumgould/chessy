import { useContext } from 'react'

import { DatabaseContext } from '@/contexts/DatabaseProvider'
import type { ChessConnection } from '@/types/database'

const useDatabase = (): ChessConnection => {
  const connection = useContext(DatabaseContext)

  if (!connection) {
    throw new Error('DatabaseProvider must wrap database consumers')
  }

  return connection
}

export default useDatabase
