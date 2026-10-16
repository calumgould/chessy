import { readBoardSummaries } from '@/data/queries'

import { useDatabaseQuery } from './useDatabaseQuery'

const tables = ['boards', 'moves']

export const useBoardSummaries = () => useDatabaseQuery(readBoardSummaries, tables)
