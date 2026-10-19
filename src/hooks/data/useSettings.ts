import { readSettings } from '@/data/queries'

import useDatabaseQuery from './useDatabaseQuery'

const tables = ['settings']

const useSettings = () => useDatabaseQuery(readSettings, tables)

export default useSettings
