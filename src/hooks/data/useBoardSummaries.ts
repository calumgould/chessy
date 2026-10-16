import { readBoardSummaries } from '@/data/queries'

import { useDatabaseQuery } from './useDatabaseQuery'

const tables = ['boards']

export const useBoardSummaries = () => useDatabaseQuery(readBoardSummaries, tables)
