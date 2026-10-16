import { DEFAULT_POSITION } from 'chess.js'
import { and, asc, eq, gt, sql } from 'drizzle-orm'

import { analysisProfiles } from '@/constants/settings'
import type { MoveInput, BoardOrientation } from '@/types/boards'
import type { ChessDatabase } from '@/types/database'
import type { AnalysisProfile } from '@/types/settings'
import { playUci, positionKey, replayMoves, visibleMoves } from '@/utils/chess/position'
import { CommandError } from '@/utils/data/CommandError'

import { readBoard, readSettingsRow } from './queries'
import { boards, moves, settings } from './schema'

const validName = (name: string) => {
  const trimmed = name.trim()

  if (!trimmed) {
    throw new CommandError('invalid', 'Enter a board name.')
  }

  return trimmed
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
    if (orientation !== 'white' && orientation !== 'black') {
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

        if (!Number.isInteger(cursor) || cursor < 0 || cursor > board.moves.length) {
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

        const chess = replayMoves(visibleMoves(board))

        try {
          playUci(chess, input.uci)
        } catch {
          throw new CommandError('invalid', 'This move is not legal in the current position.')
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
    if (!Object.hasOwn(analysisProfiles, profile)) {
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
    if (typeof show !== 'boolean') {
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
