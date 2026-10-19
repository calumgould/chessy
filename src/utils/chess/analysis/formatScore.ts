import type { EngineScore } from '@/types/analysis'
import formatLabel from '@/utils/formatLabel'

import reverseScoreBound from './reverseScoreBound'

export const formatWhiteScore = (score: EngineScore, rootTurn: 'white' | 'black'): string => {
  if (rootTurn === 'white') {
    return formatScore(score)
  }

  return formatScore({
    ...score,
    value: score.value === 0 ? 0 : -score.value,
    bound: reverseScoreBound(score.bound),
  })
}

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
    score.unit === 'mate' ? `Mate ${signed} ${bound}`.trimEnd() : `${bound}${signed} pawns`

  return turn ? `${evaluation} · ${formatLabel(turn)} POV` : evaluation
}
