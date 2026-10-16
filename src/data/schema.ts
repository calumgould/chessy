import { relations, sql } from 'drizzle-orm'
import { check, index, integer, primaryKey, sqliteTable, text } from 'drizzle-orm/sqlite-core'

export const boards = sqliteTable(
  'boards',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    cursor: integer('cursor').notNull().default(0),
    orientation: text('orientation', { enum: ['white', 'black'] })
      .notNull()
      .default('white'),
    createdAt: integer('created_at').notNull(),
    updatedAt: integer('updated_at').notNull(),
    currentFen: text('current_fen').notNull(),
    lastMoveSan: text('last_move_san'),
  },
  table => [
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
  table => [
    primaryKey({ columns: [table.boardId, table.ply] }),
    check('moves_ply', sql`${table.ply} > 0`),
  ]
)

export const settings = sqliteTable(
  'settings',
  {
    id: integer('id').primaryKey().default(1),
    activeBoardId: text('active_board_id').references(() => boards.id),
    analysisProfile: text('analysis_profile', { enum: ['quick', 'standard', 'deep'] })
      .notNull()
      .default('standard'),
    showSuggestionArrow: integer('show_suggestion_arrow', { mode: 'boolean' })
      .notNull()
      .default(true),
  },
  table => [
    check('settings_singleton', sql`${table.id} = 1`),
    check('settings_profile', sql`${table.analysisProfile} in ('quick', 'standard', 'deep')`),
    check('settings_arrow', sql`${table.showSuggestionArrow} in (0, 1)`),
  ]
)

export const boardsRelations = relations(boards, ({ many }) => ({ moves: many(moves) }))

export const movesRelations = relations(moves, ({ one }) => ({
  board: one(boards, { fields: [moves.boardId], references: [boards.id] }),
}))

export const settingsRelations = relations(settings, ({ one }) => ({
  activeBoard: one(boards, { fields: [settings.activeBoardId], references: [boards.id] }),
}))
