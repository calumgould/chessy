import { DEFAULT_POSITION } from 'chess.js'
import { and, asc, eq, gt, sql } from 'drizzle-orm'

import { analysisProfileSchema } from '@/schemas/analysis'
import { boardCursorSchema, boardNameSchema, boardOrientationSchema } from '@/schemas/boards'
import {
  autoplayIntervalSchema,
  booleanSettingSchema,
  moveFeedbackSettingSchema,
} from '@/schemas/settings'
import type {
  MoveInput,
  ResignInput,
  CheckmateConfirmationInput,
  BoardOrientation,
  BoardPlayers,
} from '@/types/boards'
import type { ChessDatabase } from '@/types/database'
import type { GameReview, ValidatedGameReview } from '@/types/games'
import type { DeepReadonly } from '@/types/readonly'
import type { AnalysisProfile } from '@/types/settings'
import { playUci, positionKey, replayMoves, visibleMoves } from '@/utils/chess/board/position'
import { isGameCompleted } from '@/utils/chess/board/status'
import parsePgn from '@/utils/chess/game/pgn'
import playerName from '@/utils/chess/game/playerName'
import validateGameReview from '@/utils/chess/review/review'
import createChessyError from '@/utils/errors/ChessyError'

import { readBoard, readSettingsRow } from './queries'
import { boards, gameMetadata, gameReviews, moves, settings } from './schema'

const validName = (name: string) => {
  const parsed = boardNameSchema.safeParse(name)

  if (!parsed.success) {
    throw createChessyError('command.invalid', 'Enter a board name.', {
      userMessage: 'Enter a board name.',
    })
  }

  return parsed.data
}

const requireBoardRow = (db: ChessDatabase, id: string) => {
  const board = db.select().from(boards).where(eq(boards.id, id)).get()

  if (!board) {
    throw createChessyError('command.missing', 'This board is no longer available.', {
      userMessage: 'This board is no longer available.',
    })
  }

  return board
}

const updatedAt = (previous: number) => Math.max(Date.now(), previous + 1)

const createCommands = (db: ChessDatabase) => ({
  importPgn(pgn: string, name?: string, players?: Partial<BoardPlayers>): string {
    const parsed = parsePgn(pgn)
    const trimmed = validName(name ?? parsed.suggestedName)
    const chess = replayMoves(parsed.moves)

    return db.transaction(
      (tx) => {
        readSettingsRow(tx)

        const at = Date.now()
        const board = tx
          .insert(boards)
          .values({
            id: sql`lower(hex(randomblob(16)))`,
            name: trimmed,
            whitePlayer: playerName(
              players?.whitePlayer === undefined ? parsed.whitePlayer : players.whitePlayer
            ),
            blackPlayer: playerName(
              players?.blackPlayer === undefined ? parsed.blackPlayer : players.blackPlayer
            ),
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

  saveGameReview(id: string, value: DeepReadonly<GameReview>): boolean {
    let review: ValidatedGameReview

    try {
      review = validateGameReview(value)
    } catch (cause) {
      throw createChessyError(
        'command.invalid',
        'This review is incomplete or unsupported. Run it again.',
        { userMessage: 'This review is incomplete or unsupported. Run it again.', cause }
      )
    }

    const reviewJson = JSON.stringify(review)

    return db.transaction(
      (tx) => {
        const board = readBoard(tx, id)

        if (!board) {
          throw createChessyError('command.missing', 'This board is no longer available.', {
            userMessage: 'This board is no longer available.',
          })
        }

        if (JSON.stringify(board.moves) !== JSON.stringify(review.sourceMoves)) {
          throw createChessyError(
            'command.stale',
            'The game changed. Run a new review of the saved moves.',
            { userMessage: 'The game changed. Run a new review of the saved moves.' }
          )
        }

        const previous = tx.select().from(gameReviews).where(eq(gameReviews.boardId, id)).get()

        if (previous?.reviewJson === reviewJson) {
          return false
        }

        if (previous) {
          throw createChessyError('command.invalid', 'This game already has a completed review.', {
            userMessage: 'This game already has a completed review.',
          })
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
      (tx) => {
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
      (tx) => {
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

  updateBoardDetails(id: string, name: string, players: BoardPlayers): boolean {
    const details = {
      name: validName(name),
      whitePlayer: playerName(players.whitePlayer),
      blackPlayer: playerName(players.blackPlayer),
    }

    return db.transaction(
      (tx) => {
        const board = requireBoardRow(tx, id)

        if (
          board.name === details.name &&
          board.whitePlayer === details.whitePlayer &&
          board.blackPlayer === details.blackPlayer
        ) {
          return false
        }

        tx.update(boards)
          .set({ ...details, updatedAt: updatedAt(board.updatedAt) })
          .where(eq(boards.id, id))
          .run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  deleteBoard(id: string): boolean {
    return db.transaction(
      (tx) => {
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
      (tx) => {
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
    if (!boardOrientationSchema.safeParse(orientation).success) {
      throw createChessyError('command.invalid', 'Choose a valid board orientation.', {
        userMessage: 'Choose a valid board orientation.',
      })
    }

    return db.transaction(
      (tx) => {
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
      (tx) => {
        const board = readBoard(tx, id)

        if (!board) {
          throw createChessyError('command.missing', 'This board is no longer available.', {
            userMessage: 'This board is no longer available.',
          })
        }

        if (!boardCursorSchema.safeParse(cursor).success || cursor > board.moves.length) {
          throw createChessyError('command.invalid', 'Choose a valid history position.', {
            userMessage: 'Choose a valid history position.',
          })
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

  confirmCheckmate(input: CheckmateConfirmationInput): boolean {
    return db.transaction(
      (tx) => {
        const board = readBoard(tx, input.boardId)

        if (
          !board ||
          readSettingsRow(tx).activeBoardId !== input.boardId ||
          positionKey(board) !== input.positionKey
        ) {
          throw createChessyError(
            'command.stale',
            'The board changed. Check the final move again.',
            {
              userMessage: 'The board changed. Check the final move again.',
            }
          )
        }

        if (board.cursor !== board.moves.length || board.gameStatus.reason !== 'checkmate') {
          throw createChessyError(
            'command.invalid',
            'Go to the final checkmate to complete this game.',
            {
              userMessage: 'Go to the final checkmate to complete this game.',
            }
          )
        }

        const row = requireBoardRow(tx, board.id)

        if (row.checkmateConfirmed) {
          return false
        }

        if (isGameCompleted(board)) {
          throw createChessyError('command.invalid', 'This game is already finished.', {
            userMessage: 'This game is already finished.',
          })
        }

        tx.update(boards)
          .set({ checkmateConfirmed: true, updatedAt: updatedAt(row.updatedAt) })
          .where(eq(boards.id, board.id))
          .run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  resignBoard(input: ResignInput): boolean {
    if (input.resignedSide !== 'white' && input.resignedSide !== 'black') {
      throw createChessyError('command.invalid', 'Choose White or Black to resign.', {
        userMessage: 'Choose White or Black to resign.',
      })
    }

    return db.transaction(
      (tx) => {
        const board = readBoard(tx, input.boardId)

        if (
          !board ||
          readSettingsRow(tx).activeBoardId !== input.boardId ||
          positionKey(board) !== input.positionKey
        ) {
          throw createChessyError('command.stale', 'The board changed. Choose resignation again.', {
            userMessage: 'The board changed. Choose resignation again.',
          })
        }

        if (board.cursor !== board.moves.length) {
          throw createChessyError('command.invalid', 'Go to the last saved move to resign.', {
            userMessage: 'Go to the last saved move to resign.',
          })
        }

        const row = requireBoardRow(tx, board.id)

        if (row.resignedSide === input.resignedSide) {
          return false
        }

        if (board.gameStatus.finished) {
          throw createChessyError('command.invalid', 'This game is already finished.', {
            userMessage: 'This game is already finished.',
          })
        }

        tx.update(boards)
          .set({ resignedSide: input.resignedSide, updatedAt: updatedAt(row.updatedAt) })
          .where(eq(boards.id, board.id))
          .run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  playMove(input: MoveInput): 'move' | 'capture' {
    return db.transaction(
      (tx) => {
        const board = readBoard(tx, input.boardId)

        if (
          !board ||
          readSettingsRow(tx).activeBoardId !== input.boardId ||
          positionKey(board) !== input.positionKey
        ) {
          throw createChessyError(
            'command.stale',
            'The board changed. Choose a move from the current position.',
            { userMessage: 'The board changed. Choose a move from the current position.' }
          )
        }

        if (isGameCompleted(board)) {
          throw createChessyError(
            'command.invalid',
            'This game is finished. Browse its saved moves instead.',
            { userMessage: 'This game is finished. Browse its saved moves instead.' }
          )
        }

        const chess = replayMoves(visibleMoves(board))

        let captured: boolean

        try {
          captured = Boolean(playUci(chess, input.uci).captured)
        } catch (cause) {
          throw createChessyError(
            'command.invalid',
            'This move is not legal in the current position.',
            { userMessage: 'This move is not legal in the current position.', cause }
          )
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

        return captured ? 'capture' : 'move'
      },
      { behavior: 'immediate' }
    )
  },

  setMoveFeedback(setting: 'moveSounds' | 'moveHaptics', enabled: boolean): boolean {
    if (
      !moveFeedbackSettingSchema.safeParse(setting).success ||
      !booleanSettingSchema.safeParse(enabled).success
    ) {
      throw createChessyError('command.invalid', 'Choose a valid feedback setting.', {
        userMessage: 'Choose a valid feedback setting.',
      })
    }

    return db.transaction(
      (tx) => {
        if (readSettingsRow(tx)[setting] === enabled) {
          return false
        }

        tx.update(settings)
          .set({ [setting]: enabled })
          .where(eq(settings.id, 1))
          .run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  setAutoplayInterval(autoplayIntervalMs: number): boolean {
    if (!autoplayIntervalSchema.safeParse(autoplayIntervalMs).success) {
      throw createChessyError('command.invalid', 'Choose a valid autoplay speed.', {
        userMessage: 'Choose a valid autoplay speed.',
      })
    }

    return db.transaction(
      (tx) => {
        if (readSettingsRow(tx).autoplayIntervalMs === autoplayIntervalMs) {
          return false
        }

        tx.update(settings).set({ autoplayIntervalMs }).where(eq(settings.id, 1)).run()

        return true
      },
      { behavior: 'immediate' }
    )
  },

  setAnalysisProfile(profile: AnalysisProfile): boolean {
    if (!analysisProfileSchema.safeParse(profile).success) {
      throw createChessyError('command.invalid', 'Choose a valid analysis profile.', {
        userMessage: 'Choose a valid analysis profile.',
      })
    }

    return db.transaction(
      (tx) => {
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
    if (!booleanSettingSchema.safeParse(show).success) {
      throw createChessyError('command.invalid', 'Choose a valid arrow setting.', {
        userMessage: 'Choose a valid arrow setting.',
      })
    }

    return db.transaction(
      (tx) => {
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

export default createCommands
