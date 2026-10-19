// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import initialMigration from './0000_curly_blackheart.sql'
import gameReviewMigration from './0001_orange_vampiro.sql'
import feedbackMigration from './0002_overjoyed_spitfire.sql'
import journal from './meta/_journal.json'

export default {
  journal,
  migrations: {
    m0000: initialMigration,
    m0001: gameReviewMigration,
    m0002: feedbackMigration,
  },
}
