import { DEFAULT_POSITION } from 'chess.js'
import { and, asc, eq, gt, sql } from 'drizzle-orm'
import { z } from 'zod'

import type { MoveInput, BoardOrientation } from '@/types/boards'
import type { ChessDatabase } from '@/types/database'
import type { GameReview } from '@/types/games'
import type { AnalysisProfile } from '@/types/settings'
import { analysisProfileSchema } from '@/utils/chess/analysisSchemas'
import { parsePgn } from '@/utils/chess/pgn'
import { playUci, positionKey, replayMoves, visibleMoves } from '@/utils/chess/position'
import { validateGameReview } from '@/utils/chess/review'
import { CommandError } from '@/utils/data/CommandError'

import { readBoard, readSettingsRow } from './queries'
import { boards, gameMetadata, gameReviews, moves, settings } from './schema'

const validName = (name: string) => {
  const parsed = z.string().trim().min(1).safeParse(name)

  if (!parsed.success) {
    throw new CommandError('invalid', 'Enter a board name.')
  }

  return parsed.data
}

const requireBoardRow = (db: ChessDatabase, id: string) => {
  const board = db.select().from(boards).where(eq(boards.id, id)).get()

  if (!board) {
    throw new CommandError('missing', 'This board is no longer available.')
  }

  return board
}

const updatedAt = (previous: number) => Math.max(Date.now(), previous + 1)

export const createCommands = (db: ChessDatabase) => ({
  importPgn(pgn: string, name?: string): string {
    const parsed = parsePgn(pgn)
    const trimmed = validName(name ?? parsed.suggestedName)
    const chess = replayMoves(parsed.moves)

    return db.transaction(
      tx => {
        readSettingsRow(tx)

        const at = Date.now()
        const board = tx
          .insert(boards)
          .values({
            id: sql`lower(hex(randomblob(16)))`,
            name: trimmed,
            cursor: parsed.moves.length,
            createdAt: at,
            updatedAt: at,
            currentFen: chess.fen(),
            lastMoveSan: chess.history().at(-1),
          })
          .returning({ id: boards.id })
          .get()

        for (const [index, uci] of parsed.moves.entries()) {
          tx.insert(moves)
            .values({ boardId: board.id, ply: index + 1, uci })
            .run()
        }

        tx.insert(gameMetadata)
          .values({
            boardId: board.id,
            importedAt: at,
            headersJson: JSON.stringify(parsed.headers),
          })
          .run()

        tx.update(settings).set({ activeBoardId: board.id }).where(eq(settings.id, 1)).run()

        return board.id
      },
      { behavior: 'immediate' }
    )
  },

  saveGameReview(id: string, value: GameReview): boolean {
    let review: GameReview

    try {
      review = validateGameReview(value)
    } catch {
      throw new CommandError('invalid', 'This review is incomplete or unsupported. Run it again.')
    }

    const reviewJson = JSON.stringify(review)

    return db.transaction(
      tx => {
        const board = readBoard(tx, id)

        if (!board) {
          throw new CommandError('missing', 'This board is no longer available.')
        }

        if (JSON.stringify(board.moves) !== JSON.stringify(review.sourceMoves)) {
          throw new CommandError('stale', 'The game changed. Run a new review of the saved moves.')
        }

        const previous = tx.select().from(gameReviews).where(eq(gameReviews.boardId, id)).get()

        if (previous?.reviewJson === reviewJson) {
          return false
        }

        if (previous) {
          throw new CommandError('invalid', 'This game already has a completed review.')
        }

        tx.insert(gameReviews).values({ boardId: id, reviewJson }).run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  createBoard(name: string): string {
    const trimmed = validName(name)

    return db.transaction(
      tx => {
        readSettingsRow(tx)

        const at = Date.now()
        const board = tx
          .insert(boards)
          .values({
            id: sql`lower(hex(randomblob(16)))`,
            name: trimmed,
            createdAt: at,
            updatedAt: at,
            currentFen: DEFAULT_POSITION,
          })
          .returning({ id: boards.id })
          .get()

        tx.update(settings).set({ activeBoardId: board.id }).where(eq(settings.id, 1)).run()

        return board.id
      },
      { behavior: 'immediate' }
    )
  },

  renameBoard(id: string, name: string): boolean {
    const trimmed = validName(name)

    return db.transaction(
      tx => {
        const board = requireBoardRow(tx, id)

        if (board.name === trimmed) {
          return false
        }

        tx.update(boards)
          .set({ name: trimmed, updatedAt: updatedAt(board.updatedAt) })
          .where(eq(boards.id, id))
          .run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  deleteBoard(id: string): boolean {
    return db.transaction(
      tx => {
        const board = tx.select({ id: boards.id }).from(boards).where(eq(boards.id, id)).get()

        if (!board) {
          return false
        }

        const current = readSettingsRow(tx)

        if (current.activeBoardId === id) {
          const first = tx
            .select({ id: boards.id })
            .from(boards)
            .where(sql`${boards.id} <> ${id}`)
            .orderBy(asc(boards.createdAt), asc(boards.id))
            .get()

          tx.update(settings)
            .set({ activeBoardId: first?.id ?? null })
            .where(eq(settings.id, 1))
            .run()
        }

        tx.delete(boards).where(eq(boards.id, id)).run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  activateBoard(id: string): boolean {
    return db.transaction(
      tx => {
        requireBoardRow(tx, id)

        if (readSettingsRow(tx).activeBoardId === id) {
          return false
        }

        tx.update(settings).set({ activeBoardId: id }).where(eq(settings.id, 1)).run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  setOrientation(id: string, orientation: BoardOrientation): boolean {
    if (!z.enum(['white', 'black']).safeParse(orientation).success) {
      throw new CommandError('invalid', 'Choose a valid board orientation.')
    }

    return db.transaction(
      tx => {
        const board = requireBoardRow(tx, id)

        if (board.orientation === orientation) {
          return false
        }

        tx.update(boards)
          .set({ orientation, updatedAt: updatedAt(board.updatedAt) })
          .where(eq(boards.id, id))
          .run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  setCursor(id: string, cursor: number): boolean {
    return db.transaction(
      tx => {
        const board = readBoard(tx, id)

        if (!board) {
          throw new CommandError('missing', 'This board is no longer available.')
        }

        if (
          !z.number().nonnegative().refine(Number.isInteger).safeParse(cursor).success ||
          cursor > board.moves.length
        ) {
          throw new CommandError('invalid', 'Choose a valid history position.')
        }

        if (cursor === board.cursor) {
          return false
        }

        const chess = replayMoves(board.moves.slice(0, cursor))

        tx.update(boards)
          .set({
            cursor,
            currentFen: chess.fen(),
            lastMoveSan: chess.history().at(-1) ?? null,
            updatedAt: updatedAt(board.updatedAt),
          })
          .where(eq(boards.id, id))
          .run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  playMove(input: MoveInput): void {
    db.transaction(
      tx => {
        const board = readBoard(tx, input.boardId)

        if (
          !board ||
          readSettingsRow(tx).activeBoardId !== input.boardId ||
          positionKey(board) !== input.positionKey
        ) {
          throw new CommandError(
            'stale',
            'The board changed. Choose a move from the current position.'
          )
        }

        if (board.gameStatus.finished) {
          throw new CommandError(
            'invalid',
            'This game is finished. Browse its saved moves instead.'
          )
        }

        const chess = replayMoves(visibleMoves(board))

        try {
          playUci(chess, input.uci)
        } catch {
          throw new CommandError('invalid', 'This move is not legal in the current position.')
        }

        const sourceChanged =
          board.cursor + 1 !== board.moves.length || board.moves[board.cursor] !== input.uci

        if (sourceChanged) {
          tx.delete(gameReviews).where(eq(gameReviews.boardId, board.id)).run()
        }

        tx.delete(moves)
          .where(and(eq(moves.boardId, board.id), gt(moves.ply, board.cursor)))
          .run()

        tx.insert(moves)
          .values({ boardId: board.id, ply: board.cursor + 1, uci: input.uci })
          .run()

        tx.update(boards)
          .set({
            cursor: board.cursor + 1,
            currentFen: chess.fen(),
            lastMoveSan: chess.history().at(-1) ?? null,
            updatedAt: updatedAt(board.updatedAt),
          })
          .where(eq(boards.id, board.id))
          .run()
      },
      { behavior: 'immediate' }
    )
  },

  setAnalysisProfile(profile: AnalysisProfile): boolean {
    if (!analysisProfileSchema.safeParse(profile).success) {
      throw new CommandError('invalid', 'Choose a valid analysis profile.')
    }

    return db.transaction(
      tx => {
        if (readSettingsRow(tx).analysisProfile === profile) {
          return false
        }

        tx.update(settings).set({ analysisProfile: profile }).where(eq(settings.id, 1)).run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  setShowSuggestionArrow(show: boolean): boolean {
    if (!z.boolean().safeParse(show).success) {
      throw new CommandError('invalid', 'Choose a valid arrow setting.')
    }

    return db.transaction(
      tx => {
        if (readSettingsRow(tx).showSuggestionArrow === show) {
          return false
        }

        tx.update(settings).set({ showSuggestionArrow: show }).where(eq(settings.id, 1)).run()

        return true
      },
      { behavior: 'immediate' }
    )
  },
})
