import { asc, desc, eq } from 'drizzle-orm'

import { gameMetadataSchema } from '@/schemas/games'
import type { BoardRecord, SavedBoardRecord } from '@/types/boards'
import type { ChessDatabase } from '@/types/database'
import type { GameMetadata, ValidatedGameReview } from '@/types/games'
import type { Preferences } from '@/types/settings'
import { replayMoves } from '@/utils/chess/board/position'
import { getGameStatus, isGameCompleted } from '@/utils/chess/board/status'
import validateGameReview, { validateGameReviewSteps } from '@/utils/chess/review/review'

import { boards, gameMetadata, gameReviews, settings } from './schema'

export const readSettingsRow = (db: ChessDatabase) => {
  const row = db.select().from(settings).where(eq(settings.id, 1)).get()

  if (!row) {
    throw new Error('Database settings are missing')
  }

  return row
}

export const readSettings = (db: ChessDatabase): Preferences => {
  const row = readSettingsRow(db)

  return {
    analysisProfile: row.analysisProfile,
    autoplayIntervalMs: row.autoplayIntervalMs,
    showSuggestionArrow: row.showSuggestionArrow,
    moveSounds: row.moveSounds,
    moveHaptics: row.moveHaptics,
  }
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

  if (row.resignedSide !== null && row.resignedSide !== 'white' && row.resignedSide !== 'black') {
    throw new Error('Board resignation is invalid')
  }

  const moves = row.moves.map((move) => move.uci)
  const gameStatus = getGameStatus(
    moves,
    row.gameMetadata ? parseGameMetadata(row.gameMetadata).headers : undefined,
    row.resignedSide
  )
  const completed =
    gameStatus.finished &&
    (gameStatus.reason !== 'checkmate' || row.checkmateConfirmed || row.gameMetadata !== null)

  return {
    id: row.id,
    name: row.name,
    whitePlayer: row.whitePlayer,
    blackPlayer: row.blackPlayer,
    cursor: row.cursor,
    orientation: row.orientation,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
    moves,
    gameStatus,
    completed,
  }
}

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

export const readReviewGames = (db: ChessDatabase) => {
  const rows = db.query.boards
    .findMany({
      orderBy: [desc(boards.updatedAt), asc(boards.id)],
      with: {
        moves: {
          columns: { ply: true, uci: true },
          orderBy: (moves, { asc }) => [asc(moves.ply)],
        },
        gameMetadata: true,
        gameReview: { columns: { boardId: true } },
      },
    })
    .sync()

  return rows.flatMap(({ moves, gameMetadata, gameReview, ...summary }) => {
    const board = toBoardRecord({ ...summary, moves, gameMetadata })
    const completed = isGameCompleted(board)
    const imported = gameMetadata !== null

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
            hasReview: gameReview !== null,
          },
        ]
      : []
  })
}

export const readBoardSummaries = (db: ChessDatabase) => {
  const rows = db.query.boards
    .findMany({
      orderBy: [desc(boards.updatedAt), asc(boards.id)],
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

    return { ...summary, completed: isGameCompleted(board), gameStatus: board.gameStatus }
  })
}

export const readSelectedReviewSnapshot = (db: ChessDatabase, boardId: string) => {
  return db.transaction((tx) => {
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
      reviewJson: board && row?.gameReview ? row.gameReview.reviewJson : null,
    }
  })
}

export function* prepareSelectedReviewData(
  snapshot: ReturnType<typeof readSelectedReviewSnapshot>
) {
  const { reviewJson, ...data } = snapshot
  const review = reviewJson !== null ? yield* validateGameReviewSteps(JSON.parse(reviewJson)) : null

  if (review && JSON.stringify(data.board?.moves) !== JSON.stringify(review.sourceMoves)) {
    throw new Error('Game review does not match the saved history')
  }

  return { ...data, review }
}

export const readSelectedReviewData = (db: ChessDatabase, boardId: string) => {
  const steps = prepareSelectedReviewData(readSelectedReviewSnapshot(db, boardId))
  let step = steps.next()

  while (!step.done) {
    step = steps.next()
  }

  return step.value
}
