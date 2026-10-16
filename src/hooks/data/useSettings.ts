import { readSettings } from '@/data/queries'

import { useDatabaseQuery } from './useDatabaseQuery'

const tables = ['settings']

export const useSettings = () => useDatabaseQuery(readSettings, tables)
