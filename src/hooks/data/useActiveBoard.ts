import { readActiveBoard } from '@/data/queries'

import { useDatabaseQuery } from './useDatabaseQuery'

const tables = ['boards', 'moves', 'settings', 'game_metadata']

export const useActiveBoard = () => useDatabaseQuery(readActiveBoard, tables)
