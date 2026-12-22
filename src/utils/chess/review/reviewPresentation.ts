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
import type { DeepReadonly } from '@/types/readonly'
import { describeWhiteScore } from '@/utils/chess/analysis/explanations'
import { formatWhiteScore } from '@/utils/chess/analysis/formatScore'
import { colorToOrientation } from '@/utils/chess/board/orientation'
import { playUci } from '@/utils/chess/board/position'
import { isTerminalDraw } from '@/utils/chess/board/status'
import { getSideToMove } from '@/utils/chess/history/ply'

export const reviewEvaluation = (
  score: EngineScore | undefined,
  ply: number,
  terminal: 'white-wins' | 'black-wins' | 'draw' | null = null
): ReviewEvaluation => {
  if (terminal) {
    return {
      description:
        terminal === 'draw'
          ? 'The game is drawn.'
          : terminal === 'white-wins'
            ? 'White wins.'
            : 'Black wins.',
      label: terminal === 'draw' ? '½–½' : terminal === 'white-wins' ? '1–0' : '0–1',
      whiteShare: terminal === 'draw' ? 0.5 : terminal === 'white-wins' ? 1 : 0,
      whiteCp: null,
    }
  }

  if (!score) {
    return { label: '—', whiteShare: null, whiteCp: null, description: 'No evaluation available.' }
  }

  const sideToMove = getSideToMove(ply)
  const label = formatWhiteScore(score, sideToMove).replace(/^Mate \+?/, 'M')

  const description = describeWhiteScore(score, sideToMove)

  if (score.unit === 'mate' && (score.bound !== 'exact' || score.value === 0)) {
    return { label, description, whiteShare: null, whiteCp: null }
  }

  const whiteValue = score.value * (sideToMove === 'white' ? 1 : -1)

  return {
    label,
    description,
    whiteCp: score.unit === 'cp' && score.bound === 'exact' ? whiteValue : null,
    whiteShare:
      score.unit === 'mate'
        ? whiteValue > 0
          ? 1
          : 0
        : 0.5 + Math.max(-1000, Math.min(1000, whiteValue)) / 2000,
  }
}

export const createSourceFrameBuilder = () => {
  const chess = new Chess()

  return (lastMove: string | null): SourceFrame => {
    const san = lastMove ? playUci(chess, lastMove).san : 'Start'

    return {
      fen: chess.fen(),
      lastMove,
      san,
      position: {
        squares: chess
          .board()
          .flat()
          .filter((piece) => piece !== null),
        turn: colorToOrientation(chess.turn()),
        checkmate: chess.isCheckmate(),
      },
      draw: isTerminalDraw(chess),
    }
  }
}

export const buildSourceFrames = (moves: readonly string[]): SourceFrame[] => {
  const nextFrame = createSourceFrameBuilder()

  return [null, ...moves].map(nextFrame)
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
  review: DeepReadonly<GameReview>,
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

export function* prepareReviewSteps(
  review: DeepReadonly<GameReview>,
  moves: ReviewedMove[],
  sourceFrames: SourceFrame[]
) {
  const frames = buildReviewFrames(review, sourceFrames)
  const overlays: MoveOverlay[] = []

  for (const [ply, frame] of frames.entries()) {
    overlays.push(
      buildMoveOverlay(
        frames[Math.max(0, ply - 1)].fen,
        frame.lastMove,
        ply ? moves[ply - 1].bestContinuation.uci[0] : undefined
      )
    )
    yield
  }

  return { review, frames, overlays, moves, counts: countReviewGrades(moves) }
}

export const prepareReview = (
  review: DeepReadonly<GameReview>,
  moves: ReviewedMove[],
  sourceFrames = buildSourceFrames(review.sourceMoves)
) => {
  const steps = prepareReviewSteps(review, moves, sourceFrames)
  let step = steps.next()

  while (!step.done) {
    step = steps.next()
  }

  return step.value
}

export const countReviewGrades = (moves: readonly ReviewedMove[]) => {
  const empty = (): Record<MoveGrade, number> => ({
    brilliant: 0,
    great: 0,
    book: 0,
    best: 0,
    excellent: 0,
    good: 0,
    inaccuracy: 0,
    mistake: 0,
    miss: 0,
    blunder: 0,
    unavailable: 0,
  })

  const counts = { white: empty(), black: empty() }

  for (const move of moves) {
    counts[move.side][move.grade] += 1
  }

  return counts
}
