import type { Color, Move } from 'chess.js'

import type { AnalysisResult, EngineScore } from '@/types/analysis'
import type { MoveGrade } from '@/types/games'
import type { DeepReadonly } from '@/types/readonly'

// Formula from https://lichess.org/page/accuracy.
export const expectedPoints = (cp: number): number => 1 / (1 + Math.exp(-0.00368208 * cp))

export const gradePointLoss = (loss: number): MoveGrade =>
  loss >= 0.2
    ? 'blunder'
    : loss >= 0.1
      ? 'mistake'
      : loss >= 0.05
        ? 'inaccuracy'
        : loss >= 0.02
          ? 'good'
          : 'excellent'

export const exactCp = (score: EngineScore | null | undefined): number | null =>
  score?.bound === 'exact' && score.unit === 'cp' ? score.value : null

const pieceValues = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 }

const materialChange = (moves: readonly Move[], side: Color): number =>
  moves.reduce((total, move) => {
    const gain =
      (move.captured ? pieceValues[move.captured] : 0) +
      (move.promotion ? pieceValues[move.promotion] - 1 : 0)

    return total + (move.color === side ? gain : -gain)
  }, 0)

export const hasGreatAlternativeGap = (
  position: DeepReadonly<Pick<AnalysisResult, 'lines'>>,
  legalMoveCount: number
): boolean => {
  const [first, second] = position.lines
  const firstCp = exactCp(first?.score)
  const secondCp = exactCp(second?.score)

  return (
    legalMoveCount > 1 &&
    firstCp !== null &&
    secondCp !== null &&
    first.depth === second.depth &&
    expectedPoints(firstCp) - expectedPoints(secondCp) >= 0.1
  )
}

export const hasSupportedSacrifice = (
  played: Move,
  bestMoves: readonly Move[],
  replies: readonly Move[],
  legalMoveCount: number
): boolean => {
  const reply = replies[0]

  return (
    legalMoveCount > 1 &&
    !['p', 'k'].includes(played.piece) &&
    !played.promotion &&
    pieceValues[played.piece] - (played.captured ? pieceValues[played.captured] : 0) >= 2 &&
    bestMoves.length >= 4 &&
    replies.length >= 3 &&
    bestMoves[0].lan === played.lan &&
    bestMoves[1].lan === reply.lan &&
    reply.captured === played.piece &&
    reply.to === played.to &&
    materialChange(bestMoves, played.color) <= -2 &&
    materialChange([played, ...replies], played.color) <= -2
  )
}

export const hasMissedMaterialOpportunity = (bestMoves: readonly Move[], played: Move): boolean =>
  bestMoves.length >= 3 &&
  bestMoves[0].lan !== played.lan &&
  bestMoves.some((move) => move.color === played.color && move.captured && move.captured !== 'p') &&
  materialChange(bestMoves, played.color) >= 2
