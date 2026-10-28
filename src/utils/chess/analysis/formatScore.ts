import type { EngineScore } from '@/types/analysis'
import type { MoveGrade } from '@/types/games'
import formatLabel from '@/utils/formatLabel'

import reverseScoreBound from './reverseScoreBound'

export const toWhiteScore = (score: EngineScore, rootTurn: 'white' | 'black'): EngineScore =>
  rootTurn === 'white'
    ? score
    : {
        ...score,
        value: score.value === 0 ? 0 : -score.value,
        bound: reverseScoreBound(score.bound),
      }

export const formatWhiteScore = (score: EngineScore, rootTurn: 'white' | 'black'): string =>
  formatScore(toWhiteScore(score, rootTurn))

export const formatEvalLoss = (lossCp: number): string =>
  `Eval loss vs best: ${(lossCp / 100).toFixed(2)}`

export const isConfirmedFirstChoice = (
  grade: MoveGrade,
  bestMove: string | undefined,
  playedMove: string | undefined
): boolean =>
  (grade === 'best' || grade === 'great' || grade === 'brilliant' || grade === 'book') &&
  Boolean(bestMove) &&
  bestMove === playedMove

export const formatScore = (score: EngineScore, turn?: 'white' | 'black'): string => {
  const value = score.unit === 'cp' ? score.value / 100 : score.value

  const signed = `${value > 0 ? '+' : ''}${score.unit === 'cp' ? value.toFixed(2) : value}`

  let bound = ''

  if (score.unit === 'mate') {
    if (score.bound === 'lower') {
      bound = '(lower bound) '
    } else if (score.bound === 'upper') {
      bound = '(upper bound) '
    }
  } else if (score.bound === 'lower') {
    bound = '≥ '
  } else if (score.bound === 'upper') {
    bound = '≤ '
  }

  const evaluation =
    score.unit === 'mate' ? `Mate ${signed} ${bound}`.trimEnd() : `${bound}${signed}`

  return turn ? `${evaluation} · ${formatLabel(turn)} POV` : evaluation
}
