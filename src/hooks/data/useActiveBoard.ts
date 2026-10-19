import { readActiveBoard } from '@/data/queries'

import useDatabaseQuery from './useDatabaseQuery'

const tables = ['boards', 'moves', 'settings', 'game_metadata']

const useActiveBoard = () => useDatabaseQuery(readActiveBoard, tables)

export default useActiveBoard
