import type { AnalysisResult, EngineIdentity } from '@/types/analysis'
import Stockfish from '@modules/chessy-stockfish/src/ChessyStockfishModule'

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

    const result = await Stockfish.analyze({ requestId: identity.requestId, moves, nodes })

    if (signal.aborted || !result) {
      return null
    }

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
