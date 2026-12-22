import { useIsFocused } from '@react-navigation/native'
import { useLayoutEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import type { OnMoveFeedback } from '@/types/feedback'
import { cursorFeedback } from '@/utils/chess/history/moveFeedback'

const useReviewProgressFeedback = (
  source: string,
  moves: readonly string[],
  ply: number,
  san: string,
  onFeedback: OnMoveFeedback
) => {
  const focused = useIsFocused()

  const [foreground, setForeground] = useState(AppState.currentState === 'active')

  const previous = useRef<{ source: string; ply: number } | null>(null)

  useLayoutEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      previous.current = null
      setForeground(state === 'active')
    })

    return () => subscription.remove()
  }, [])

  useLayoutEffect(() => {
    const from = previous.current

    previous.current = focused && AppState.currentState === 'active' ? { source, ply } : null

    if (focused && foreground && from?.source === source && ply === from.ply + 1) {
      const event = cursorFeedback(moves, from.ply, ply, false, san)

      if (event) {
        onFeedback(event)
      }
    }
  }, [source, moves, ply, san, focused, foreground, onFeedback])
}

export default useReviewProgressFeedback
