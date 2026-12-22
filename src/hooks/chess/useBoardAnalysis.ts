import { useIsFocused } from '@react-navigation/native'
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { AppState } from 'react-native'

import analysisProfiles from '@/constants/settings'
import { maxAnalysisLines } from '@/schemas/analysis'
import analyzePosition from '@/services/stockfish'
import type { AnalysisState } from '@/types/analysis'
import type { BoardRecord } from '@/types/boards'
import type { ReviewedMove } from '@/types/games'
import type { AnalysisProfile } from '@/types/settings'
import { explainAnalysis } from '@/utils/chess/analysis/explanations'
import deriveLastMoveReview, {
  validateCompletedAnalysis,
} from '@/utils/chess/analysis/lastMoveReview'
import { positionKey, replayMoves } from '@/utils/chess/board/position'
import { isGameCompleted } from '@/utils/chess/board/status'

const idle: AnalysisState = { status: 'idle', identity: null, analysis: null, error: null }

export type LastMoveFeedbackState = {
  status: 'idle' | 'analyzing' | 'ready' | 'unavailable' | 'error'
  move: ReviewedMove | null
  error: string | null
}

const waiting: LastMoveFeedbackState = { status: 'analyzing', move: null, error: null }

let requestSequence = 0

const useBoardAnalysis = (
  board: BoardRecord | null,
  noLegalMoves: boolean,
  analysisProfile: AnalysisProfile
) => {
  const focused = useIsFocused()

  const [foreground, setForeground] = useState(AppState.currentState === 'active')
  const [retryVersion, setRetryVersion] = useState(0)
  const [feedbackRetry, setFeedbackRetry] = useState(0)
  const [owned, setOwned] = useState<{ ownerKey: string; snapshot: AnalysisState } | null>(null)
  const [feedback, setFeedback] = useState<{
    workKey: string
    snapshot: LastMoveFeedbackState
  } | null>(null)

  const completedCurrent = useRef<{ ownerKey: string; snapshot: AnalysisState } | null>(null)
  const completedOwner = useRef<string | null>(null)
  const evidenceCache = useRef(new Map<string, AnalysisState>())

  const boardId = board?.id
  const key = board ? positionKey(board) : null
  const moveLine = board?.moves.slice(0, board.cursor).join(' ') ?? ''
  const nodes = analysisProfiles[analysisProfile].nodes

  const finished = useMemo(() => (board ? isGameCompleted(board) : false), [board])
  const enabled = Boolean(boardId && key && !finished && !noLegalMoves && focused && foreground)

  const ownerKey = JSON.stringify([boardId, key, nodes, retryVersion])
  const workKey = JSON.stringify([ownerKey, feedbackRetry])

  const lastMoveSan = useMemo(() => {
    try {
      return moveLine ? (replayMoves(moveLine.split(' ')).history().at(-1) ?? null) : null
    } catch {
      return null
    }
  }, [moveLine])

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      setForeground(state === 'active')
    })

    return () => subscription.remove()
  }, [])

  useLayoutEffect(() => {
    if (!enabled || !boardId || !key || completedOwner.current === workKey) {
      return
    }

    completedOwner.current = null

    const controller = new AbortController()
    const moves = moveLine ? moveLine.split(' ') : []
    const currentBoard = { id: boardId, moves, cursor: moves.length }
    const cacheKey = (current: typeof currentBoard) =>
      JSON.stringify([boardId, positionKey(current), nodes])
    const remember = (current: typeof currentBoard, snapshot: AnalysisState) => {
      if (!validateCompletedAnalysis(current, snapshot)) {
        return false
      }

      const id = cacheKey(current)
      const cache = evidenceCache.current

      cache.delete(id)
      cache.set(id, snapshot)

      if (cache.size > 4) {
        cache.delete(cache.keys().next().value!)
      }

      return true
    }

    const publishFeedback = (snapshot: LastMoveFeedbackState) => {
      if (!controller.signal.aborted) {
        setFeedback({ workKey, snapshot })
      }
    }

    const run = async () => {
      await Promise.resolve()

      if (controller.signal.aborted) {
        return
      }

      publishFeedback(waiting)

      let current =
        completedCurrent.current?.ownerKey === ownerKey ? completedCurrent.current.snapshot : null

      if (!current) {
        const identity = { boardId, positionKey: key, requestId: `analysis-${++requestSequence}` }
        const pending: AnalysisState = {
          status: 'analyzing',
          identity,
          analysis: null,
          error: null,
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

            publishFeedback({
              status: 'error',
              move: null,
              error: 'Position analysis is unavailable.',
            })

            return
          }

          const analysis = await analyzePosition(
            identity,
            moves,
            nodes,
            controller.signal,
            maxAnalysisLines
          )

          if (controller.signal.aborted) {
            return
          }

          current = { ...pending, status: analysis ? 'ready' : 'idle', analysis }

          if (analysis?.complete) {
            completedCurrent.current = { ownerKey, snapshot: current }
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

            publishFeedback({
              status: 'error',
              move: null,
              error: 'Could not analyze the current position.',
            })
          }

          return
        }
      }

      setOwned({ ownerKey, snapshot: current })

      if (!remember(currentBoard, current)) {
        publishFeedback({
          status: 'unavailable',
          move: null,
          error: 'No usable completed current-position evidence. Retry analysis.',
        })

        return
      }

      if (!moves.length) {
        completedOwner.current = workKey

        return
      }

      const previousBoard = { ...currentBoard, cursor: moves.length - 1 }
      let previous = evidenceCache.current.get(cacheKey(previousBoard))

      try {
        if (!previous) {
          const identity = {
            boardId,
            positionKey: positionKey(previousBoard),
            requestId: `analysis-${++requestSequence}`,
          }
          const analysis = await analyzePosition(
            identity,
            moves.slice(0, -1),
            nodes,
            controller.signal
          )

          if (controller.signal.aborted) {
            return
          }

          previous = { status: analysis ? 'ready' : 'idle', identity, analysis, error: null }

          if (!remember(previousBoard, previous)) {
            publishFeedback({
              status: 'unavailable',
              move: null,
              error: 'No usable completed evidence for the position before this move.',
            })

            return
          }
        }

        const move = deriveLastMoveReview(currentBoard, previous, current)

        publishFeedback({ status: move ? 'ready' : 'unavailable', move, error: null })
        completedOwner.current = workKey
      } catch {
        publishFeedback({
          status: 'error',
          move: null,
          error: 'Could not analyze the position before this move.',
        })
      }
    }

    void run()

    return () => controller.abort()
  }, [enabled, boardId, key, moveLine, nodes, ownerKey, workKey])

  const current = owned?.ownerKey === ownerKey ? owned.snapshot : idle

  const explanation = useMemo(
    () =>
      board && current.analysis && current.identity
        ? explainAnalysis(board, current.analysis, current.identity)
        : null,
    [board, current.analysis, current.identity]
  )

  const visible =
    !finished &&
    (enabled ||
      (!noLegalMoves && current.status === 'ready' && current.analysis?.complete === true))

  const snapshot = visible ? current : idle
  const rejected = Boolean(snapshot.analysis && !explanation)

  const lastMove = feedback?.workKey === workKey ? feedback.snapshot : waiting
  const lastMoveFeedback =
    !finished && !noLegalMoves && lastMoveSan
      ? !enabled && lastMove.status === 'analyzing'
        ? { ...lastMove, status: 'idle' as const }
        : lastMove
      : null

  const retry = useCallback(() => setRetryVersion((version) => version + 1), [])

  const retryLastMove = useCallback(() => {
    const completed = completedCurrent.current

    if (board && board.cursor > 0) {
      evidenceCache.current.delete(
        JSON.stringify([board.id, positionKey({ ...board, cursor: board.cursor - 1 }), nodes])
      )
    }

    if (
      completed?.ownerKey === ownerKey &&
      board &&
      validateCompletedAnalysis(board, completed.snapshot)
    ) {
      setFeedbackRetry((version) => version + 1)
    } else {
      setRetryVersion((version) => version + 1)
    }
  }, [board, ownerKey, nodes])

  return {
    snapshot,
    explanation: visible ? explanation : null,
    rejected,
    retry,
    lastMoveFeedback,
    lastMoveSan,
    retryLastMove,
  }
}

export default useBoardAnalysis
