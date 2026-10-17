import { readReviewGames } from '@/data/queries'

import { useDatabaseQuery } from './useDatabaseQuery'

const tables = ['boards', 'moves', 'game_metadata', 'game_reviews']

export const useReviewGames = () => useDatabaseQuery(readReviewGames, tables)
