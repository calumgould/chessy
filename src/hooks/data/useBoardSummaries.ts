import { readBoardSummaries } from '@/data/queries'

import useDatabaseQuery from './useDatabaseQuery'

const tables = ['boards', 'moves', 'game_metadata']

const useBoardSummaries = () => useDatabaseQuery(readBoardSummaries, tables)

export default useBoardSummaries
