import { Chess, type Move } from 'chess.js'

import type { EngineScore } from '@/types/analysis'
import type { GameReview, ValidatedGameReview, MoveGrade, ReviewedMove } from '@/types/games'

import { playUci } from './position'
import { validateGameReview } from './review'

const gradeLoss = (loss: number): MoveGrade =>
  loss >= 200 ? 'blunder' : loss >= 100 ? 'mistake' : loss >= 50 ? 'inaccuracy' : 'good'

const pieceNames = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }

const observedFacts = (moves: Move[]): string => {
  const facts = moves.flatMap(move => {
    const observed: string[] = []

    if (move.captured) {
      const side = move.color === 'w' ? 'White' : 'Black'
      const opponent = move.color === 'w' ? 'Black' : 'White'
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

/** Grades use Chessy's v1 thresholds, not another site's accuracy model. */
export const deriveValidatedMoveReviews = (review: ValidatedGameReview): ReviewedMove[] => {
  const chess = new Chess()

  return review.sourceMoves.map((uci, index) => {
    const before = review.positions[index]
    const after = review.positions[index + 1]
    const beforeScore = before.lines[0]?.score ?? null
    const rootAfterScore = after.lines[0]?.score
    const afterScore: EngineScore | null = rootAfterScore
      ? {
          ...rootAfterScore,
          value: -rootAfterScore.value,
          bound:
            rootAfterScore.bound === 'lower'
              ? 'upper'
              : rootAfterScore.bound === 'upper'
                ? 'lower'
                : 'exact',
        }
      : null
    const side = chess.turn() === 'w' ? 'white' : 'black'
    const bestChess = new Chess(chess.fen())
    const bestUci = before.lines[0]?.pv ?? []
    const bestMoves = bestUci.map(move => playUci(bestChess, move))
    const played = playUci(chess, uci)
    const playedChess = new Chess(chess.fen())
    const replyUci = after.lines[0]?.pv ?? []
    const replies = replyUci.map(move => playUci(playedChess, move))
    const terminalMate = chess.isCheckmate()
    const terminalDraw = chess.isStalemate() || chess.isInsufficientMaterial()
    const exactBefore = beforeScore?.bound === 'exact'
    const exactAfter = afterScore?.bound === 'exact'
    let grade: MoveGrade = 'unavailable'
    let lossCp: number | null = null
    let reason = 'No comparable score.'

    if (exactBefore && before.bestMove === uci) {
      grade = 'best'
      reason = 'Engine’s first choice.'
    } else if (
      exactBefore &&
      beforeScore.unit === 'cp' &&
      (terminalDraw || (exactAfter && afterScore.unit === 'cp'))
    ) {
      lossCp = Math.max(0, beforeScore.value - (terminalDraw ? 0 : afterScore!.value))
      grade = gradeLoss(lossCp)
      reason = terminalDraw
        ? `Draw by stalemate or insufficient material. Evaluation drop: ${lossCp} cp.`
        : `Evaluation drop: ${lossCp} cp.`
    } else if (terminalMate) {
      reason = 'Gives checkmate.'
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

    const preferredSan = bestMoves[0]?.san ?? null
    const comparison =
      preferredSan && preferredSan !== played.san ? ` Preferred: ${preferredSan}.` : ''

    return {
      ply: index + 1,
      side,
      playedSan: played.san,
      preferredSan,
      grade,
      symbol:
        grade === 'inaccuracy'
          ? '?!'
          : grade === 'mistake'
            ? '?'
            : grade === 'blunder'
              ? '??'
              : null,
      lossCp,
      beforeScore,
      afterScore,
      description: `${
        lossCp !== null
          ? terminalDraw
            ? 'Draw by stalemate or insufficient material.'
            : 'Compared with the engine’s first choice.'
          : reason
      }${observedFacts([played, ...replies.slice(0, 1)])}`,
      explanation: `${reason}${comparison}${observedFacts([played, ...replies.slice(0, 1)])}`,
      bestContinuation: {
        uci: [...bestUci],
        san: bestMoves.map(move => move.san),
        score: beforeScore,
      },
      playedContinuation: {
        uci: [uci, ...replyUci],
        san: [played.san, ...replies.map(move => move.san)],
        score: afterScore,
      },
    }
  })
}
