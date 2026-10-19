// This file is required for Expo/React Native SQLite migrations - https://orm.drizzle.team/quick-sqlite/expo

import initialMigration from './0000_cool_shinobi_shaw.sql'
import journal from './meta/_journal.json'

export default {
  journal,
  migrations: {
    m0000: initialMigration,
  },
}
