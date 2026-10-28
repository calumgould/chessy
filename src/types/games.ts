import type { PieceSymbol } from 'chess.js'
import type { z } from 'zod'

import type { readReviewGames } from '@/data/queries'
import type { gameMetadataSchema, gameReviewSchema, reviewPositionSchema } from '@/schemas/games'
import type { EngineScore } from '@/types/analysis'
import type { BoardPlayers, BoardPosition } from '@/types/boards'
import type { DeepReadonly } from '@/types/readonly'

export type ParsedPgn = BoardPlayers & {
  headers: Record<string, string>
  moves: string[]
  suggestedName: string
}

export type GameMetadata = z.infer<typeof gameMetadataSchema>

export type ReviewPosition = z.infer<typeof reviewPositionSchema>

export type GameReview = z.infer<typeof gameReviewSchema>

declare const validatedGameReview: unique symbol

export type ValidatedGameReview = DeepReadonly<GameReview> & {
  readonly [validatedGameReview]: true
}

export type GameStatus =
  | { finished: false; result: '*'; reason: null }
  | {
      finished: true
      result: '1-0' | '0-1' | '1/2-1/2'
      reason: 'checkmate' | 'stalemate' | 'insufficient-material' | 'declared' | 'resignation'
    }

export type MoveGrade =
  | 'brilliant'
  | 'great'
  | 'book'
  | 'best'
  | 'excellent'
  | 'good'
  | 'inaccuracy'
  | 'mistake'
  | 'miss'
  | 'blunder'
  | 'unavailable'

type ReviewContinuation = { uci: string[]; san: string[]; score: EngineScore | null }

export type ReviewedMove = {
  ply: number
  side: 'white' | 'black'
  playedSan: string
  preferredSan: string | null
  grade: MoveGrade
  symbol: '!' | '!!' | '?!' | '?' | '??' | '×' | null
  lossCp: number | null
  beforeScore: EngineScore | null
  afterScore: EngineScore | null
  description: string
  explanation: string
  bestContinuation: ReviewContinuation
  playedContinuation: ReviewContinuation
}

export type ReviewProgress = { completedPositions: number; totalPositions: number; ply: number }

export type ReviewDisplayProgress = { ratio: number; ply: number; cancel?: () => void }

export type ReviewEvaluation = {
  description: string
  label: string
  whiteShare: number | null
  whiteCp: number | null
}

export type SourceFrame = {
  fen: string
  lastMove: string | null
  san: string
  position: Pick<BoardPosition, 'squares' | 'turn' | 'checkmate'>
  draw: boolean
}

export type ReviewFrame = SourceFrame & { evaluation: ReviewEvaluation }

export type MoveOverlay = {
  actual: string | null
  preferred: { uci: string; color: 'w' | 'b'; piece: PieceSymbol } | null
}

export type ReviewGameSummary = ReturnType<typeof readReviewGames>[number]
