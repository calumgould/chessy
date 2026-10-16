import { asc, eq } from 'drizzle-orm'

import type { BoardRecord } from '@/types/boards'
import type { ChessDatabase } from '@/types/database'
import type { Preferences } from '@/types/settings'
import { isCompletedGame } from '@/utils/chess/status'

import { boards, settings } from './schema'

export const readSettingsRow = (db: ChessDatabase) => {
  const row = db.select().from(settings).where(eq(settings.id, 1)).get()

  if (!row) {
    throw new Error('Database settings are missing')
  }

  return row
}

export const readSettings = (db: ChessDatabase): Preferences => {
  const row = readSettingsRow(db)

  return { analysisProfile: row.analysisProfile, showSuggestionArrow: row.showSuggestionArrow }
}

export const readBoard = (db: ChessDatabase, id: string): BoardRecord | null => {
  const row = db.query.boards
    .findFirst({
      where: eq(boards.id, id),
      with: { moves: { orderBy: (moves, { asc }) => [asc(moves.ply)] } },
    })
    .sync()

  return row ? toBoardRecord(row) : null
}

type BoardWithMoves = typeof boards.$inferSelect & { moves: { ply: number; uci: string }[] }

const toBoardRecord = (row: BoardWithMoves): BoardRecord => {
  if (row.cursor > row.moves.length || row.moves.some((move, index) => move.ply !== index + 1)) {
    throw new Error('Board history is incomplete')
  }

  return {
    id: row.id,
    name: row.name,
    cursor: row.cursor,
    orientation: row.orientation,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    moves: row.moves.map(move => move.uci),
  }
}

/** Selection, board metadata and ordered history come from one SQLite snapshot. */
export const readActiveBoard = (db: ChessDatabase): BoardRecord | null => {
  const row = db.query.settings
    .findFirst({
      where: eq(settings.id, 1),
      with: {
        activeBoard: { with: { moves: { orderBy: (moves, { asc }) => [asc(moves.ply)] } } },
      },
    })
    .sync()

  if (!row || (row.activeBoardId !== null && !row.activeBoard)) {
    throw new Error('Active board could not be loaded')
  }

  return row.activeBoard ? toBoardRecord(row.activeBoard) : null
}

export const readBoardSummaries = (db: ChessDatabase) => {
  const rows = db.query.boards
    .findMany({
      orderBy: [asc(boards.createdAt), asc(boards.id)],
      with: {
        moves: {
          columns: { ply: true, uci: true },
          orderBy: (moves, { asc }) => [asc(moves.ply)],
        },
      },
    })
    .sync()

  return rows.map(({ moves, ...summary }) => {
    const board = toBoardRecord({ ...summary, moves })

    return {
      ...summary,
      completed: isCompletedGame(summary.currentFen, board.moves.slice(board.cursor)),
    }
  })
}
