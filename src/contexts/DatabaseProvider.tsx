import { createContext, type ReactNode } from 'react'

import type { ChessConnection } from '@/types/database'

export const DatabaseContext = createContext<ChessConnection | null>(null)

const DatabaseProvider = ({
  connection,
  children,
}: {
  connection: ChessConnection
  children: ReactNode
}) => <DatabaseContext.Provider value={connection}>{children}</DatabaseContext.Provider>

export default DatabaseProvider
