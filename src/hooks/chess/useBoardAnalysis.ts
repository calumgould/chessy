import { useIsFocused } from '@react-navigation/native'
import { useCallback, useEffect, useLayoutEffect, useState } from 'react'
import { AppState } from 'react-native'

import { analysisProfiles } from '@/constants/settings'
import { analyzePosition } from '@/services/stockfish'
import type { AnalysisState } from '@/types/analysis'
import type { BoardRecord } from '@/types/boards'
import type { AnalysisProfile } from '@/types/settings'
import { explainAnalysis } from '@/utils/chess/explanations'
import { positionKey } from '@/utils/chess/position'

const idle: AnalysisState = { status: 'idle', identity: null, analysis: null, error: null }

let requestSequence = 0

export const useBoardAnalysis = (
  board: BoardRecord | null,
  noLegalMoves: boolean,
  analysisProfile: AnalysisProfile
) => {
  const focused = useIsFocused()
  const [foreground, setForeground] = useState(AppState.currentState === 'active')
  const [retryVersion, setRetryVersion] = useState(0)
  const [owned, setOwned] = useState<{ ownerKey: string; snapshot: AnalysisState } | null>(null)

  const boardId = board?.id
  const key = board ? positionKey(board) : null
  const moveLine = board?.moves.slice(0, board.cursor).join(' ') ?? ''
  const nodes = analysisProfiles[analysisProfile].nodes
  const enabled = Boolean(boardId && key && !noLegalMoves && focused && foreground)
  const ownerKey = JSON.stringify([boardId, key, nodes, retryVersion])

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      setForeground(state === 'active')
    })

    return () => subscription.remove()
  }, [])

  useLayoutEffect(() => {
    if (!enabled || !boardId || !key) {
      return
    }

    const identity = { boardId, positionKey: key, requestId: `analysis-${++requestSequence}` }
    const controller = new AbortController()
    const moves = moveLine ? moveLine.split(' ') : []
    const pending: AnalysisState = { status: 'analyzing', identity, analysis: null, error: null }

    const run = async () => {
      await Promise.resolve()

      if (controller.signal.aborted) {
        return
      }

      setOwned({ ownerKey, snapshot: pending })

      try {
        if (moves.length > 4096) {
          setOwned({
            ownerKey,
            snapshot: {
              ...pending,
              status: 'error',
              error: 'Analysis supports up to 4,096 half-moves. Your board changes are kept.',
            },
          })

          return
        }

        const analysis = await analyzePosition(identity, moves, nodes, controller.signal)

        if (!controller.signal.aborted) {
          setOwned({
            ownerKey,
            snapshot: { ...pending, status: analysis ? 'ready' : 'idle', analysis },
          })
        }
      } catch {
        if (!controller.signal.aborted) {
          setOwned({
            ownerKey,
            snapshot: {
              ...pending,
              status: 'error',
              error: 'Could not analyze this position. Retry analysis.',
            },
          })
        }
      }
    }

    void run()

    return () => {
      controller.abort()
      setOwned(null)
    }
  }, [enabled, boardId, key, moveLine, nodes, ownerKey])

  const snapshot = enabled && owned?.ownerKey === ownerKey ? owned.snapshot : idle
  const explanation =
    board && snapshot.analysis && snapshot.identity
      ? explainAnalysis(board, snapshot.analysis, snapshot.identity)
      : null
  const rejected = Boolean(snapshot.analysis && !explanation)
  const retry = useCallback(() => setRetryVersion(version => version + 1), [])

  return { snapshot, explanation, rejected, retry }
}
