import { useIsFocused } from '@react-navigation/native'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import runGameReview from '@/services/gameReview'
import type { BoardCommands, BoardRecord } from '@/types/boards'
import type { ReviewProgress, ValidatedGameReview } from '@/types/games'
import type { AnalysisProfile } from '@/types/settings'
import { isChessyError } from '@/utils/errors/ChessyError'
import getSaveErrorMessage from '@/utils/errors/getSaveErrorMessage'

type ReviewRunState =
  | {
      status: 'idle' | 'cancelled'
      progress: null
      unsavedReview: null
      error: null
    }
  | {
      status: 'running'
      progress: ReviewProgress | null
      unsavedReview: null
      error: null
    }
  | {
      status: 'error'
      progress: null
      unsavedReview: null
      error: string
    }
  | {
      status: 'unsaved'
      progress: ReviewProgress
      unsavedReview: ValidatedGameReview
      error: string
    }
  | {
      status: 'saved'
      progress: ReviewProgress
      unsavedReview: null
      error: null
    }

type ReviewRunEligibility = {
  eligible?: boolean
  hasCompletedReview?: boolean
}

const idle: ReviewRunState = {
  status: 'idle',
  progress: null,
  unsavedReview: null,
  error: null,
}

const useGameReviewRunner = (
  board: BoardRecord | null,
  profile: AnalysisProfile,
  saveGameReview: BoardCommands['saveGameReview'],
  eligibility: ReviewRunEligibility = {}
) => {
  const focused = useIsFocused()

  const [foreground, setForeground] = useState(AppState.currentState === 'active')
  const [owned, setOwned] = useState<{
    key: string
    state: ReviewRunState
    signal?: AbortSignal
  } | null>(null)

  const active = useRef<AbortController | null>(null)
  const appActive = useRef(AppState.currentState === 'active')
  const live = useRef<{ key: string; enabled: boolean } | null>(null)

  const boardId = board?.id

  const source = JSON.stringify(board?.moves ?? [])
  const key = JSON.stringify([boardId, source, profile])

  const enabled = Boolean(
    boardId &&
    board?.moves.length &&
    focused &&
    foreground &&
    eligibility.eligible !== false &&
    !eligibility.hasCompletedReview
  )

  const snapshot = owned?.key === key ? owned.state : idle
  const canStart = enabled && snapshot.status !== 'saved' && snapshot.status !== 'unsaved'

  if (owned && owned.key !== key) {
    setOwned(null)
  }

  const cancel = useCallback(() => {
    const controller = active.current

    if (controller) {
      active.current = null
      controller.abort()

      const owner = live.current

      if (owner) {
        setOwned({ key: owner.key, state: { ...idle, status: 'cancelled' } })
      }
    }
  }, [])

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      appActive.current = state === 'active'

      if (!appActive.current) {
        cancel()
      }

      setForeground(appActive.current)
    })

    return () => subscription.remove()
  }, [cancel])

  useLayoutEffect(() => {
    live.current = { key, enabled }

    return () => {
      live.current = null

      const controller = active.current

      active.current = null
      controller?.abort()
    }
  }, [key, enabled])

  const save = useCallback(
    (review: ValidatedGameReview, owner: string) => {
      if (live.current?.key !== owner || !live.current.enabled || !appActive.current) {
        return
      }

      const progress: ReviewProgress = {
        completedPositions: review.positions.length,
        totalPositions: review.positions.length,
        ply: review.sourceMoves.length,
      }

      try {
        saveGameReview(boardId!, review)
        setOwned({ key: owner, state: { ...idle, status: 'saved', progress } })
      } catch (error) {
        if (
          isChessyError(error) &&
          (error.code === 'command.invalid' ||
            error.code === 'command.missing' ||
            error.code === 'command.stale')
        ) {
          setOwned({
            key: owner,
            state: { ...idle, status: 'error', error: getSaveErrorMessage(error) },
          })

          return
        }

        setOwned({
          key: owner,
          state: {
            status: 'unsaved',
            progress,
            unsavedReview: review,
            error: 'Review finished but could not be saved. Retry saving; no new search is needed.',
          },
        })
      }
    },
    [boardId, saveGameReview]
  )

  const start = useCallback(async () => {
    if (
      !canStart ||
      live.current?.key !== key ||
      !live.current.enabled ||
      !appActive.current ||
      !boardId
    ) {
      return
    }

    active.current?.abort()

    const controller = new AbortController()

    active.current = controller

    const current = () =>
      active.current === controller &&
      !controller.signal.aborted &&
      live.current?.key === key &&
      live.current.enabled &&
      appActive.current

    setOwned({ key, state: { ...idle, status: 'running' }, signal: controller.signal })

    try {
      const review = await runGameReview(
        { boardId, sourceMoves: JSON.parse(source) as string[], profile },
        controller.signal,
        (progress) => {
          if (current()) {
            setOwned({
              key,
              state: { ...idle, status: 'running', progress },
              signal: controller.signal,
            })
          }
        }
      )

      if (current()) {
        if (review) {
          save(review, key)
        } else {
          setOwned({ key, state: { ...idle, status: 'cancelled' } })
        }
      }
    } catch {
      if (current()) {
        setOwned({
          key,
          state: {
            ...idle,
            status: 'error',
            error:
              'Could not complete the review. Retry or choose a deeper analysis profile. No partial review was saved.',
          },
        })
      }
    } finally {
      if (active.current === controller) {
        active.current = null
      }
    }
  }, [canStart, key, boardId, source, profile, save])

  const retrySave = useCallback(() => {
    if (snapshot.status === 'unsaved') {
      save(snapshot.unsavedReview, key)
    }
  }, [snapshot, key, save])

  const visible =
    snapshot.status === 'running' && (!enabled || owned?.signal?.aborted)
      ? { ...idle, status: 'cancelled' as const }
      : snapshot

  return {
    snapshot: visible,
    canStart,
    canRetrySave: enabled && snapshot.status === 'unsaved',
    start,
    cancel,
    retrySave,
  }
}

export default useGameReviewRunner
