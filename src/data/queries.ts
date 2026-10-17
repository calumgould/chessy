import { asc, eq, getTableColumns } from 'drizzle-orm'

import type { BoardRecord, SavedBoardRecord } from '@/types/boards'
import type { ChessDatabase } from '@/types/database'
import type { GameMetadata, ValidatedGameReview } from '@/types/games'
import type { Preferences } from '@/types/settings'
import { gameMetadataSchema } from '@/utils/chess/gameSchemas'
import { replayMoves } from '@/utils/chess/position'
import { validateGameReview } from '@/utils/chess/review'
import { getGameStatus } from '@/utils/chess/status'

import { boards, gameMetadata, gameReviews, moves, settings } from './schema'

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

export const readGameMetadata = (db: ChessDatabase, id: string): GameMetadata | null => {
  const row = db.select().from(gameMetadata).where(eq(gameMetadata.boardId, id)).get()

  if (!row) {
    return null
  }

  return parseGameMetadata(row)
}

const parseGameMetadata = (row: typeof gameMetadata.$inferSelect): GameMetadata => {
  const parsed = gameMetadataSchema.safeParse({
    boardId: row.boardId,
    importedAt: row.importedAt,
    headers: JSON.parse(row.headersJson),
  })

  if (!parsed.success) {
    throw new Error('Game metadata is invalid')
  }

  return parsed.data
}

export const readGameReviewPresence = (db: ChessDatabase, boardId: string): boolean =>
  Boolean(
    db
      .select({ boardId: gameReviews.boardId })
      .from(gameReviews)
      .where(eq(gameReviews.boardId, boardId))
      .get()
  )

export const readGameReview = (db: ChessDatabase, id: string): ValidatedGameReview | null => {
  const row = db.query.boards
    .findFirst({
      where: eq(boards.id, id),
      with: {
        moves: { orderBy: (moves, { asc }) => [asc(moves.ply)] },
        gameReview: true,
        gameMetadata: true,
      },
    })
    .sync()

  if (!row?.gameReview) {
    return null
  }

  return parseSavedReview(toBoardRecord(row), row.gameReview.reviewJson)
}

const parseSavedReview = (board: BoardRecord, reviewJson: string): ValidatedGameReview => {
  const review = validateGameReview(JSON.parse(reviewJson))

  if (JSON.stringify(board.moves) !== JSON.stringify(review.sourceMoves)) {
    throw new Error('Game review does not match the saved history')
  }

  return review
}

export const readBoard = (db: ChessDatabase, id: string): SavedBoardRecord | null => {
  const row = db.query.boards
    .findFirst({
      where: eq(boards.id, id),
      with: {
        moves: { orderBy: (moves, { asc }) => [asc(moves.ply)] },
        gameMetadata: true,
      },
    })
    .sync()

  return row ? toBoardRecord(row) : null
}

type BoardWithMoves = typeof boards.$inferSelect & {
  moves: { ply: number; uci: string }[]
  gameMetadata: typeof gameMetadata.$inferSelect | null
}

const toBoardRecord = (row: BoardWithMoves): SavedBoardRecord => {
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
    gameStatus: getGameStatus(
      row.moves.map(move => move.uci),
      row.gameMetadata ? parseGameMetadata(row.gameMetadata).headers : undefined
    ),
  }
}

/** Selection, board metadata and ordered history come from one SQLite snapshot. */
export const readActiveBoard = (db: ChessDatabase): SavedBoardRecord | null => {
  const row = db.query.settings
    .findFirst({
      where: eq(settings.id, 1),
      with: {
        activeBoard: {
          with: {
            moves: { orderBy: (moves, { asc }) => [asc(moves.ply)] },
            gameMetadata: true,
          },
        },
      },
    })
    .sync()

  if (!row || (row.activeBoardId !== null && !row.activeBoard)) {
    throw new Error('Active board could not be loaded')
  }

  return row.activeBoard ? toBoardRecord(row.activeBoard) : null
}

/** One snapshot; list rows need review presence, not the per-position evidence JSON. */
export const readReviewGames = (db: ChessDatabase) => {
  const rows = db
    .select({
      ...getTableColumns(boards),
      movePly: moves.ply,
      moveUci: moves.uci,
      importedBoardId: gameMetadata.boardId,
      importedAt: gameMetadata.importedAt,
      headersJson: gameMetadata.headersJson,
      reviewedBoardId: gameReviews.boardId,
    })
    .from(boards)
    .leftJoin(moves, eq(moves.boardId, boards.id))
    .leftJoin(gameMetadata, eq(gameMetadata.boardId, boards.id))
    .leftJoin(gameReviews, eq(gameReviews.boardId, boards.id))
    .orderBy(asc(boards.createdAt), asc(boards.id), asc(moves.ply))
    .all()
  const games = new Map<
    string,
    {
      summary: typeof boards.$inferSelect
      moves: BoardWithMoves['moves']
      metadata: typeof gameMetadata.$inferSelect | null
      hasReview: boolean
    }
  >()

  for (const row of rows) {
    const {
      movePly,
      moveUci,
      importedBoardId,
      importedAt,
      headersJson,
      reviewedBoardId,
      ...summary
    } = row
    let game = games.get(summary.id)

    if (!game) {
      game = {
        summary,
        moves: [],
        metadata:
          importedBoardId !== null
            ? { boardId: importedBoardId, importedAt: importedAt!, headersJson: headersJson! }
            : null,
        hasReview: reviewedBoardId !== null,
      }

      games.set(summary.id, game)
    }

    if (movePly !== null && moveUci !== null) {
      game.moves.push({ ply: movePly, uci: moveUci })
    }
  }

  return [...games.values()].flatMap(({ summary, moves, metadata, hasReview }) => {
    const board = toBoardRecord({ ...summary, moves, gameMetadata: metadata })
    const completed = board.gameStatus.finished
    const imported = metadata !== null

    return imported || completed
      ? [
          {
            ...summary,
            completed,
            gameStatus: board.gameStatus,
            imported,
            moveCount: moves.length,
            finalFen:
              board.cursor === board.moves.length
                ? summary.currentFen
                : replayMoves(board.moves).fen(),
            hasReview,
          },
        ]
      : []
  })
}

export const readBoardSummaries = (db: ChessDatabase) => {
  const rows = db.query.boards
    .findMany({
      orderBy: [asc(boards.createdAt), asc(boards.id)],
      with: {
        gameMetadata: true,
        moves: {
          columns: { ply: true, uci: true },
          orderBy: (moves, { asc }) => [asc(moves.ply)],
        },
      },
    })
    .sync()

  return rows.map(({ moves, gameMetadata, ...summary }) => {
    const board = toBoardRecord({ ...summary, moves, gameMetadata })

    return { ...summary, completed: board.gameStatus.finished, gameStatus: board.gameStatus }
  })
}

/** Selected review resources share one read transaction, independent of active selection. */
export const readSelectedReviewData = (db: ChessDatabase, boardId: string) => {
  return db.transaction(tx => {
    const preferences = readSettings(tx)
    const row = tx.query.boards
      .findFirst({
        where: eq(boards.id, boardId),
        with: {
          moves: { orderBy: (moves, { asc }) => [asc(moves.ply)] },
          gameMetadata: true,
          gameReview: true,
        },
      })
      .sync()
    const board = row ? toBoardRecord(row) : null

    return {
      boardId,
      board,
      settings: preferences,
      metadata: row?.gameMetadata ? parseGameMetadata(row.gameMetadata) : null,
      review: board && row?.gameReview ? parseSavedReview(board, row.gameReview.reviewJson) : null,
    }
  })
}

export type SelectedReviewData = ReturnType<typeof readSelectedReviewData>
