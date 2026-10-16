import { useMemo } from 'react'

import { createCommands } from '@/data/commands'

import { useDatabase } from './useDatabase'

export const useBoardCommands = () => {
  const { db } = useDatabase()

  return useMemo(() => createCommands(db), [db])
}
