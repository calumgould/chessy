import { useMemo } from 'react'

import createCommands from '@/data/commands'

import useDatabase from './useDatabase'

const useBoardCommands = () => {
  const { db } = useDatabase()

  return useMemo(() => createCommands(db), [db])
}

export default useBoardCommands
