import { relations, sql } from 'drizzle-orm'
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const boards = sqliteTable(
  'boards',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    whitePlayer: text('white_player'),
    blackPlayer: text('black_player'),
    resignedSide: text('resigned_side', { enum: ['white', 'black'] }),
    checkmateConfirmed: integer('checkmate_confirmed', { mode: 'boolean' })
      .notNull()
      .default(false),
    cursor: integer('cursor').notNull().default(0),
    orientation: text('orientation', { enum: ['white', 'black'] })
      .notNull()
      .default('white'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    currentFen: text('current_fen').notNull(),
    lastMoveSan: text('last_move_san'),
  },
  (table) => [
    index('boards_creation_order').on(table.createdAt, table.id),
    check('boards_name', sql`length(trim(${table.name})) > 0`),
    check('boards_cursor', sql`${table.cursor} >= 0`),
    check('boards_orientation', sql`${table.orientation} in ('white', 'black')`),
    check('boards_timestamps', sql`${table.updatedAt} >= ${table.createdAt}`),
  ]
)

export const moves = sqliteTable(
  'moves',
  {
    boardId: text('board_id')
      .notNull()
      .references(() => boards.id, { onDelete: 'cascade' }),
    ply: integer('ply').notNull(),
    uci: text('uci').notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.boardId, table.ply] }),
    check('moves_ply', sql`${table.ply} > 0`),
  ]
)

export const gameMetadata = sqliteTable('game_metadata', {
  boardId: text('board_id')
    .primaryKey()
    .references(() => boards.id, { onDelete: 'cascade' }),
  importedAt: integer('imported_at').notNull(),
  headersJson: text('headers_json').notNull(),
})

export const gameReviews = sqliteTable('game_reviews', {
  boardId: text('board_id')
    .primaryKey()
    .references(() => boards.id, { onDelete: 'cascade' }),
  reviewJson: text('review_json').notNull(),
})

export const settings = sqliteTable(
  'settings',
  {
    id: integer('id').primaryKey().default(1),
    activeBoardId: text('active_board_id').references(() => boards.id),
    analysisProfile: text('analysis_profile', { enum: ['quick', 'standard', 'deep'] })
      .notNull()
      .default('standard'),
    autoplayIntervalMs: integer('autoplay_interval_ms').notNull().default(500),
    moveSounds: integer('move_sounds', { mode: 'boolean' }).notNull().default(true),
    moveHaptics: integer('move_haptics', { mode: 'boolean' }).notNull().default(true),
    showSuggestionArrow: integer('show_suggestion_arrow', { mode: 'boolean' })
      .notNull()
      .default(true),
  },
  (table) => [
    check('settings_singleton', sql`${table.id} = 1`),
    check('settings_profile', sql`${table.analysisProfile} in ('quick', 'standard', 'deep')`),
    check(
      'settings_autoplay_interval',
      sql`${table.autoplayIntervalMs} between 250 and 2000 and ${table.autoplayIntervalMs} % 250 = 0`
    ),
    check('settings_sounds', sql`${table.moveSounds} in (0, 1)`),
    check('settings_haptics', sql`${table.moveHaptics} in (0, 1)`),
    check('settings_arrow', sql`${table.showSuggestionArrow} in (0, 1)`),
  ]
)

export const boardsRelations = relations(boards, ({ many, one }) => ({
  moves: many(moves),
  gameReview: one(gameReviews),
  gameMetadata: one(gameMetadata),
}))

export const gameMetadataRelations = relations(gameMetadata, ({ one }) => ({
  board: one(boards, { fields: [gameMetadata.boardId], references: [boards.id] }),
}))

export const gameReviewsRelations = relations(gameReviews, ({ one }) => ({
  board: one(boards, { fields: [gameReviews.boardId], references: [boards.id] }),
}))

export const movesRelations = relations(moves, ({ one }) => ({
  board: one(boards, { fields: [moves.boardId], references: [boards.id] }),
}))

export const settingsRelations = relations(settings, ({ one }) => ({
  activeBoard: one(boards, { fields: [settings.activeBoardId], references: [boards.id] }),
}))
