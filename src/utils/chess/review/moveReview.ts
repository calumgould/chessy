import { Chess, type Move } from 'chess.js'

import gradeSymbols from '@/constants/reviewGrades'
import type { AnalysisResult, EngineScore } from '@/types/analysis'
import type { GameReview, ValidatedGameReview, MoveGrade, ReviewedMove } from '@/types/games'
import type { DeepReadonly } from '@/types/readonly'
import reverseScoreBound from '@/utils/chess/analysis/reverseScoreBound'
import { colorToOrientation, getOppositeOrientation } from '@/utils/chess/board/orientation'
import { playUci } from '@/utils/chess/board/position'
import { isTerminalDraw } from '@/utils/chess/board/status'
import matchOpeningPrefixes from '@/utils/chess/game/openings'
import formatLabel from '@/utils/formatLabel'

import {
  exactCp,
  expectedPoints,
  gradePointLoss,
  hasGreatAlternativeGap,
  hasMissedMaterialOpportunity,
  hasSupportedSacrifice,
} from './moveGrading'
import validateGameReview from './review'

const pieceNames = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }

const observedFacts = (moves: Move[]): string => {
  const facts = moves.flatMap((move) => {
    const observed: string[] = []

    if (move.captured) {
      const side = formatLabel(colorToOrientation(move.color))
      const opponent = formatLabel(getOppositeOrientation(colorToOrientation(move.color)))
      const square = move.isEnPassant() ? `${move.to[0]}${move.from[1]}` : move.to

      observed.push(
        `${move.san}: ${side} captures ${opponent}’s ${pieceNames[move.captured]} on ${square}${move.isEnPassant() ? ' en passant' : ''}`
      )
    }

    if (move.promotion) {
      observed.push(`${move.san} promotes to ${move.promotion.toUpperCase()}`)
    }

    if (move.san.endsWith('#')) {
      observed.push(`${move.san} gives checkmate`)
    } else if (move.san.endsWith('+')) {
      observed.push(`${move.san} gives check`)
    }

    return observed
  })

  return facts.length ? ` ${facts.slice(0, 2).join('; ')}.` : ''
}

export const deriveMoveReviews = (value: GameReview): ReviewedMove[] =>
  deriveValidatedMoveReviews(validateGameReview(value))

type MoveReviewEvidence = DeepReadonly<Pick<AnalysisResult, 'bestMove' | 'lines'>>

export const deriveMoveReview = (
  position: { before: Chess; after: Chess; played: Move },
  before: MoveReviewEvidence,
  after: MoveReviewEvidence,
  ply: number,
  opening: ReturnType<typeof matchOpeningPrefixes>[number],
  continuations?: { bestMoves: Move[]; replies: Move[] }
): ReviewedMove => {
  const { before: root, after: chess, played } = position
  const uci = played.lan
  const beforeScore = before.lines[0]?.score ?? null
  const rootAfterScore = after.lines[0]?.score
  const afterScore: EngineScore | null = rootAfterScore
    ? {
        ...rootAfterScore,
        value: -rootAfterScore.value,
        bound: reverseScoreBound(rootAfterScore.bound),
      }
    : null
  const side = colorToOrientation(root.turn())
  const legalMoveCount = root.moves().length
  const bestChess = new Chess(root.fen())
  const bestUci = before.lines[0]?.pv ?? []
  const bestMoves = continuations?.bestMoves ?? bestUci.map((move) => playUci(bestChess, move))
  const playedChess = new Chess(chess.fen())
  const replyUci = after.lines[0]?.pv ?? []
  const replies = continuations?.replies ?? replyUci.map((move) => playUci(playedChess, move))
  const terminalMate = chess.isCheckmate()
  const terminalDraw = isTerminalDraw(chess)
  const exactBefore = beforeScore?.bound === 'exact'
  const exactAfter = afterScore?.bound === 'exact'
  const beforeCp = exactCp(beforeScore)
  const afterCp = terminalDraw ? 0 : exactCp(afterScore)
  const playedCandidate = before.lines.find(
    (line) => line.pv[0] === uci && line.depth === before.lines[0]?.depth
  )
  const candidateCp =
    !terminalDraw && beforeCp !== null && afterCp !== null ? exactCp(playedCandidate?.score) : null
  const comparisonCp = candidateCp ?? afterCp
  const pointLoss =
    beforeCp !== null && comparisonCp !== null
      ? Math.max(0, expectedPoints(beforeCp) - expectedPoints(comparisonCp))
      : null
  const firstChoice = before.bestMove === uci
  const horizonConflict =
    exactBefore &&
    exactAfter &&
    (beforeScore.unit !== afterScore.unit ||
      (beforeScore.unit === 'mate' && Math.sign(beforeScore.value) !== Math.sign(afterScore.value)))
  let grade: MoveGrade = 'unavailable'
  let lossCp: number | null = null
  let reason = 'No comparable score.'

  if (terminalMate) {
    grade = 'best'
    reason = 'Gives checkmate.'
  } else if (exactBefore && firstChoice && !horizonConflict && !terminalDraw) {
    grade = 'best'
    reason = 'Engine’s first choice.'
  } else if (beforeCp !== null && comparisonCp !== null && pointLoss !== null) {
    lossCp = Math.max(0, beforeCp - comparisonCp)
    grade = gradePointLoss(pointLoss)
    reason = `${terminalDraw ? 'Draw by stalemate or insufficient material. ' : ''}Eval loss vs best: ${(lossCp / 100).toFixed(2)}. Outcome-estimate drop: ${(pointLoss * 100).toFixed(1)} points.`
  } else if (terminalDraw) {
    reason = 'Draw by stalemate or insufficient material. No comparable score.'
  } else if (exactBefore && beforeScore.unit === 'mate' && beforeScore.value > 0) {
    reason =
      exactAfter && afterScore.unit === 'mate' && afterScore.value > 0
        ? 'Keeps a forced mate.'
        : exactAfter && afterScore.unit === 'cp'
          ? 'Earlier search found mate; later search did not.'
          : 'No comparable mate score.'
  } else if (exactAfter && afterScore.unit === 'mate' && afterScore.value < 0) {
    reason =
      exactBefore && beforeScore.unit === 'mate' && beforeScore.value < 0
        ? 'Still faces forced mate.'
        : 'Allows forced mate.'
  } else if (exactAfter && afterScore.unit === 'mate' && afterScore.value > 0) {
    reason = 'Finds a forced mate.'
  }

  let special = false

  if (
    !terminalMate &&
    !terminalDraw &&
    beforeCp !== null &&
    afterCp !== null &&
    pointLoss !== null
  ) {
    if (
      firstChoice &&
      pointLoss < 0.02 &&
      expectedPoints(beforeCp) >= 0.2 &&
      expectedPoints(beforeCp) <= 0.8 &&
      afterCp >= 0 &&
      hasSupportedSacrifice(played, bestMoves, replies, legalMoveCount)
    ) {
      grade = 'brilliant'
      reason =
        'The legal engine lines support a non-pawn sacrifice with a lasting material deficit and a non-losing exact evaluation.'

      special = true
    } else if (firstChoice && pointLoss < 0.02 && hasGreatAlternativeGap(before, legalMoveCount)) {
      grade = 'great'
      reason =
        'Engine’s first choice; the exact, same-depth second candidate is at least 10 outcome-estimate points worse.'

      special = true
    } else if (opening && pointLoss < 0.05 && beforeCp >= -100 && afterCp >= -100) {
      grade = 'book'
      reason = opening.name ? `${opening.name}.` : 'Book opening move.'

      special = true
    } else if (
      pointLoss >= 0.1 &&
      beforeCp >= 100 &&
      hasMissedMaterialOpportunity(bestMoves, played)
    ) {
      grade = 'miss'
      reason = `The legal preferred line gains material; the played move loses ${(pointLoss * 100).toFixed(1)} outcome-estimate points.`
      special = true
    }
  }

  const preferredSan = bestMoves[0]?.san ?? null
  const comparison =
    preferredSan && preferredSan !== played.san ? ` Preferred: ${preferredSan}.` : ''

  return {
    ply,
    side,
    playedSan: played.san,
    preferredSan,
    grade,
    symbol: gradeSymbols[grade],
    lossCp,
    beforeScore,
    afterScore,
    description: `${
      grade === 'best' && !terminalMate
        ? ''
        : lossCp !== null && !special && grade !== 'unavailable'
          ? terminalDraw
            ? 'Draw by stalemate or insufficient material.'
            : candidateCp !== null
              ? 'Compared with Stockfish’s candidates from the same position.'
              : 'Compared with the engine’s first choice.'
          : reason
    }${observedFacts([played, ...replies.slice(0, 1)])}`.trim(),
    explanation: `${reason}${comparison}${observedFacts([played, ...replies.slice(0, 1)])}`,
    bestContinuation: {
      uci: [...bestUci],
      san: bestMoves.map((move) => move.san),
      score: beforeScore,
    },
    playedContinuation: {
      uci: [uci, ...replyUci],
      san: [played.san, ...replies.map((move) => move.san)],
      score: afterScore,
    },
  }
}

export function* deriveValidatedMoveReviewSteps(
  review: ValidatedGameReview
): Generator<void, ReviewedMove[]> {
  const chess = new Chess()
  const openings = matchOpeningPrefixes(review.sourceMoves)
  const moves: ReviewedMove[] = []
  let bestMoves: Move[] | undefined

  const continuation = function* (root: Chess, ply: number): Generator<void, Move[]> {
    const line = new Chess(root.fen())
    const played: Move[] = []

    for (const uci of review.positions[ply].lines[0]?.pv ?? []) {
      played.push(playUci(line, uci))
      yield
    }

    return played
  }

  for (const [index, uci] of review.sourceMoves.entries()) {
    const before = new Chess(chess.fen())

    bestMoves ??= yield* continuation(before, index)
    const played = playUci(chess, uci)
    const replies = yield* continuation(chess, index + 1)

    moves.push(
      deriveMoveReview(
        { before, after: chess, played },
        review.positions[index],
        review.positions[index + 1],
        index + 1,
        openings[index],
        { bestMoves, replies }
      )
    )
    bestMoves = replies
    yield
  }

  return moves
}

export const deriveValidatedMoveReviews = (review: ValidatedGameReview): ReviewedMove[] => {
  const steps = deriveValidatedMoveReviewSteps(review)
  let step = steps.next()

  while (!step.done) {
    step = steps.next()
  }

  return step.value
}
