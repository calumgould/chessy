import type { PieceSymbol, Square } from 'chess.js'

import type createCommands from '@/data/commands'
import type { readBoardSummaries } from '@/data/queries'
import type { GameStatus } from '@/types/games'

export type BoardOrientation = 'white' | 'black'

export type Promotion = 'q' | 'r' | 'b' | 'n'

export type BoardLegalMove = {
  uci: string
  from: Square
  to: Square
  promotion?: PieceSymbol
  san: string
}

type BoardPlacedPiece = {
  square: Square
  type: PieceSymbol
  color: 'w' | 'b'
}

export type BoardPosition = {
  positionKey: string
  moves: string[]
  fen: string
  squares: BoardPlacedPiece[]
  turn: BoardOrientation
  legalMoves: BoardLegalMove[]
  inCheck: boolean
  checkmate: boolean
  stalemate: boolean
  insufficientMaterial: boolean
  threefoldClaimAvailable: boolean
  fiftyMoveClaimAvailable: boolean
  noLegalMoves: boolean
}

export type BoardHistoryEntry = {
  uci: string
  san: string
  ply: number
  visible: boolean
}

export type BoardPlayers = {
  whitePlayer: string | null
  blackPlayer: string | null
}

export type BoardRecord = Partial<BoardPlayers> & {
  id: string
  name: string
  moves: string[]
  cursor: number
  orientation: BoardOrientation
  createdAt: number
  updatedAt: number
  gameStatus?: GameStatus
  completed?: boolean
}

export type SavedBoardRecord = BoardRecord &
  BoardPlayers & {
    gameStatus: GameStatus
    completed: boolean
  }

export type ResignInput = {
  boardId: string
  positionKey: string
  resignedSide: BoardOrientation
}

export type CheckmateConfirmationInput = { boardId: string; positionKey: string }

export type MoveInput = { boardId: string; positionKey: string; uci: string }

export type BoardCommands = ReturnType<typeof createCommands>

export type BoardSummary = ReturnType<typeof readBoardSummaries>[number]
