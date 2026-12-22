import { maxAnalysisLines } from '@/schemas/analysis'
import stockfishResultSchema from '@/schemas/stockfish'
import type { AnalysisResult, EngineIdentity } from '@/types/analysis'
import Stockfish from '@modules/chessy-stockfish/src/ChessyStockfishModule'

const analyzePosition = async (
  identity: EngineIdentity & { requestId: string },
  moves: string[],
  nodes: number,
  signal: AbortSignal,
  multiPV = 3
): Promise<AnalysisResult | null> => {
  if (!Number.isInteger(multiPV) || multiPV < 1 || multiPV > maxAnalysisLines) {
    throw new Error('Invalid analysis candidate count')
  }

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

    const value = await Stockfish.analyze({ requestId: identity.requestId, moves, nodes, multiPV })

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
      lines: result.lines.map((line) => ({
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

export default analyzePosition
