import { Chess } from 'chess.js'

import type { EngineScore } from '@/types/analysis'
import type { BoardOrientation } from '@/types/boards'
import type {
  GameReview,
  ReviewEvaluation,
  SourceFrame,
  ReviewFrame,
  MoveOverlay,
  MoveGrade,
  ReviewedMove,
} from '@/types/games'
import { formatWhiteScore } from '@/utils/chess/formatScore'
import { playUci } from '@/utils/chess/position'

export const reviewEvaluation = (
  score: EngineScore | undefined,
  ply: number,
  terminal: 'white-wins' | 'black-wins' | 'draw' | null = null
): ReviewEvaluation => {
  if (terminal) {
    return {
      label:
        terminal === 'draw'
          ? 'Draw'
          : `${terminal === 'white-wins' ? 'White' : 'Black'} wins · Checkmate`,
      whiteShare: terminal === 'draw' ? 0.5 : terminal === 'white-wins' ? 1 : 0,
    }
  }

  if (!score) {
    return { label: 'Evaluation unavailable', whiteShare: null }
  }

  const label = formatWhiteScore(score, ply % 2 ? 'black' : 'white')

  if (score.bound !== 'exact' || (score.unit === 'mate' && score.value === 0)) {
    return { label: `Uncertain · ${label} · White POV`, whiteShare: null }
  }

  const whiteValue = score.value * (ply % 2 ? -1 : 1)

  return {
    label: `${label} · White POV`,
    whiteShare:
      score.unit === 'mate'
        ? whiteValue > 0
          ? 1
          : 0
        : 0.5 + Math.max(-1000, Math.min(1000, whiteValue)) / 2000,
  }
}

export const buildSourceFrames = (moves: readonly string[]): SourceFrame[] => {
  const chess = new Chess()

  return [null, ...moves].map(lastMove => {
    const san = lastMove ? playUci(chess, lastMove).san : 'Start'

    return {
      fen: chess.fen(),
      lastMove,
      san,
      position: {
        squares: chess
          .board()
          .flat()
          .filter(piece => piece !== null),
        turn: chess.turn() === 'w' ? 'white' : 'black',
        checkmate: chess.isCheckmate(),
      },
      draw: chess.isStalemate() || chess.isInsufficientMaterial(),
    }
  })
}

export const buildMoveOverlay = (
  beforeFen: string,
  actual: string | null,
  preferredUci?: string
): MoveOverlay => {
  if (!actual || !preferredUci || actual === preferredUci) {
    return { actual, preferred: null }
  }

  const chess = new Chess(beforeFen)
  const preferred = playUci(chess, preferredUci)

  return {
    actual,
    preferred: {
      uci: preferredUci,
      color: preferred.color,
      piece: preferred.promotion ?? preferred.piece,
    },
  }
}

export const squarePlacement = (square: string, orientation: BoardOrientation) => {
  const file = square.charCodeAt(0) - 'a'.charCodeAt(0)
  const rank = Number(square[1]) - 1

  return {
    left: `${(orientation === 'white' ? file : 7 - file) * 12.5}%` as const,
    top: `${(orientation === 'white' ? 7 - rank : rank) * 12.5}%` as const,
  }
}

export const buildReviewFrames = (
  review: GameReview,
  sourceFrames = buildSourceFrames(review.sourceMoves)
): ReviewFrame[] =>
  sourceFrames.map((frame, ply) => ({
    ...frame,
    evaluation: reviewEvaluation(
      review.positions[ply].lines[0]?.score,
      ply,
      frame.position.checkmate
        ? frame.position.turn === 'white'
          ? 'black-wins'
          : 'white-wins'
        : frame.draw
          ? 'draw'
          : null
    ),
  }))

export const prepareReview = (
  review: GameReview,
  moves: ReviewedMove[],
  sourceFrames = buildSourceFrames(review.sourceMoves)
) => {
  const frames = buildReviewFrames(review, sourceFrames)
  const overlays = frames.map((frame, ply) =>
    buildMoveOverlay(
      frames[Math.max(0, ply - 1)].fen,
      frame.lastMove,
      ply ? moves[ply - 1].bestContinuation.uci[0] : undefined
    )
  )

  return { review, frames, overlays, moves, counts: countReviewGrades(moves) }
}

export const countReviewGrades = (moves: readonly ReviewedMove[]) => {
  const empty = (): Record<MoveGrade, number> => ({
    best: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    blunder: 0,
    unavailable: 0,
  })
  const counts = { white: empty(), black: empty() }

  for (const move of moves) {
    counts[move.side][move.grade] += 1
  }

  return counts
}
