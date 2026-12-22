import { useIsFocused } from '@react-navigation/native'
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import type { SourceFrame } from '@/types/games'
import { createSourceFrameBuilder } from '@/utils/chess/review/reviewPresentation'
import scheduleAfterPaint from '@/utils/scheduleAfterPaint'

type Preparation =
  | { key: string; status: 'ready'; frames: SourceFrame[] }
  | { key: string; status: 'error'; frames: null }

const usePreparedSourceFrames = (boardId: string, moves: readonly string[], enabled = true) => {
  const focused = useIsFocused()

  const [foreground, setForeground] = useState(AppState.currentState === 'active')
  const [attempt, setAttempt] = useState(0)
  const [prepared, setPrepared] = useState<Preparation | null>(null)

  const cancelWork = useRef<(() => void) | null>(null)
  const key = JSON.stringify([boardId, moves])
  const moveContent = JSON.stringify(moves)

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
    if (!enabled || !focused || !foreground || prepared?.key === key) {
      return
    }

    let cancelled = false
    let cancelFrame: (() => void) | undefined
    let nextFrame: ReturnType<typeof createSourceFrameBuilder> | undefined
    let line: string[] = []
    const frames: SourceFrame[] = []
    let ply = 0

    const chunk = () => {
      if (cancelled) {
        return
      }

      try {
        if (!nextFrame) {
          nextFrame = createSourceFrameBuilder()
          line = JSON.parse(moveContent)
          frames.push(nextFrame(null))
        }

        const start = performance.now()
        let count = 0

        while (ply < line.length && count < 16 && (count === 0 || performance.now() - start < 8)) {
          frames.push(nextFrame(line[ply++]))
          count++
        }

        if (ply === line.length) {
          if (!cancelled) {
            setPrepared({ key, status: 'ready', frames })
          }
        } else {
          cancelFrame = scheduleAfterPaint(chunk)
        }
      } catch {
        if (!cancelled) {
          setPrepared({ key, status: 'error', frames: null })
        }
      }
    }

    cancelFrame = scheduleAfterPaint(chunk)

    const cancel = () => {
      cancelled = true
      cancelFrame?.()
    }

    cancelWork.current = cancel

    return cancel
  }, [key, moveContent, enabled, focused, foreground, attempt, prepared?.key])

  const retry = useCallback(() => {
    setPrepared(null)
    setAttempt((value) => value + 1)
  }, [])

  return {
    status: prepared?.key === key ? prepared.status : ('loading' as const),
    frames: prepared?.key === key && prepared.status === 'ready' ? prepared.frames : null,
    retry,
  }
}

export default usePreparedSourceFrames
