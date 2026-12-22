import { useIsFocused } from '@react-navigation/native'
import { useLayoutEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import type { SourceFrame, ValidatedGameReview } from '@/types/games'
import { deriveValidatedMoveReviewSteps } from '@/utils/chess/review/moveReview'
import { prepareReviewSteps, type prepareReview } from '@/utils/chess/review/reviewPresentation'
import scheduleAfterPaint from '@/utils/scheduleAfterPaint'

const usePreparedReview = (evidence: ValidatedGameReview | null, frames: SourceFrame[] | null) => {
  const focused = useIsFocused()

  const [foreground, setForeground] = useState(AppState.currentState === 'active')
  const [attempt, setAttempt] = useState(0)

  const cancelWork = useRef<(() => void) | null>(null)

  const [result, setResult] = useState<{
    evidence: ValidatedGameReview
    frames: SourceFrame[]
    model: ReturnType<typeof prepareReview> | null
    failed: boolean
  } | null>(null)

  useLayoutEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        cancelWork.current?.()
        setAttempt((value) => value + 1)
      }

      setForeground(state === 'active')
    })

    return () => subscription.remove()
  }, [])

  useLayoutEffect(() => {
    if (
      !evidence ||
      !frames ||
      !focused ||
      !foreground ||
      (result?.evidence === evidence && result.frames === frames)
    ) {
      return
    }

    let cancelled = false
    let cancelTask: (() => void) | undefined
    const steps = (function* () {
      const moves = yield* deriveValidatedMoveReviewSteps(evidence)

      return yield* prepareReviewSteps(evidence, moves, frames)
    })()

    const chunk = () => {
      if (cancelled) {
        return
      }

      try {
        const start = performance.now()
        let step = steps.next()

        while (!step.done && performance.now() - start < 8) {
          step = steps.next()
        }

        if (step.done) {
          setResult({ evidence, frames, model: step.value, failed: false })
        } else {
          cancelTask = scheduleAfterPaint(chunk)
        }
      } catch {
        setResult({ evidence, frames, model: null, failed: true })
      }
    }

    cancelTask = scheduleAfterPaint(chunk)

    const cancel = () => {
      cancelled = true
      cancelTask?.()
    }

    cancelWork.current = cancel

    return cancel
  }, [evidence, frames, focused, foreground, result, attempt])

  return result?.evidence === evidence && result?.frames === frames
    ? result
    : { model: null, failed: false }
}

export default usePreparedReview
