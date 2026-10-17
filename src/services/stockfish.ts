import { z } from 'zod'

import type { AnalysisResult, EngineIdentity } from '@/types/analysis'
import { engineLineSchema, engineScoreSchema } from '@/utils/chess/analysisSchemas'
import Stockfish from '@modules/chessy-stockfish/src/ChessyStockfishModule'

const stockfishResultSchema = z.object({
  requestId: z.string(),
  bestMove: z.string(),
  rootFen: z.string(),
  lines: z
    .array(
      engineLineSchema.extend({
        nodes: z.number().nonnegative(),
        score: engineScoreSchema.extend({ bound: z.enum(['exact', 'lowerbound', 'upperbound']) }),
      })
    )
    .max(3),
})

export const analyzePosition = async (
  identity: EngineIdentity & { requestId: string },
  moves: string[],
  nodes: number,
  signal: AbortSignal
): Promise<AnalysisResult | null> => {
  const cancel = async () => {
    try {
      await Stockfish.cancel(identity.requestId)
    } catch {
      console.warn('Could not cancel Stockfish request')
    }
  }

  signal.addEventListener('abort', cancel)

  try {
    if (signal.aborted) {
      return null
    }

    await Stockfish.prepare()

    if (signal.aborted) {
      return null
    }

    const value = await Stockfish.analyze({ requestId: identity.requestId, moves, nodes })

    if (signal.aborted || value === null) {
      return null
    }

    const result = stockfishResultSchema.parse(value)

    if (result.requestId !== identity.requestId) {
      throw new Error('Engine returned a different request')
    }

    return {
      ...identity,
      bestMove: result.bestMove,
      complete: true,
      lines: result.lines.map(line => ({
        rank: line.rank,
        depth: line.depth,
        nodes: line.nodes,
        pv: line.pv,
        score: {
          ...line.score,
          bound:
            line.score.bound === 'lowerbound'
              ? 'lower'
              : line.score.bound === 'upperbound'
                ? 'upper'
                : 'exact',
        },
      })),
    }
  } finally {
    signal.removeEventListener('abort', cancel)
  }
}
