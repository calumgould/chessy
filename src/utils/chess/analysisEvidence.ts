import { Chess } from 'chess.js'

import type { AnalysisResult, EngineIdentity } from '@/types/analysis'

import { analysisResultSchema } from './analysisSchemas'
import { playUci } from './position'

/** The caller owns the history-replayed root; FEN clones only check continuation legality. */
export const validateAnalysisEvidence = (
  root: Chess,
  value: AnalysisResult,
  expected: EngineIdentity & { requestId: string }
) => {
  try {
    const analysis = analysisResultSchema.parse(value)

    if (
      analysis.boardId !== expected.boardId ||
      analysis.positionKey !== expected.positionKey ||
      analysis.requestId !== expected.requestId ||
      root.moves().length === 0
    ) {
      return null
    }

    const ranked = [...analysis.lines].sort((a, b) => a.rank - b.rank)
    const top = ranked[0]

    if (
      ranked.some((line, index) => line.rank !== index + 1) ||
      new Set(ranked.map(line => line.pv[0])).size !== ranked.length ||
      !top ||
      (analysis.complete && analysis.bestMove !== top.pv[0])
    ) {
      return null
    }

    const lines = ranked.map(line => {
      const continuation = new Chess(root.fen())

      return { ...line, moves: line.pv.map(uci => playUci(continuation, uci)) }
    })

    return { lines, bestMove: top.pv[0] }
  } catch {
    return null
  }
}
