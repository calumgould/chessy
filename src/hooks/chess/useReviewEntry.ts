import { useIsFocused } from '@react-navigation/native'
import { useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

/** Focus and profile changes cannot rearm a consumed entry intent. */
export const useReviewEntry = ({
  intentKey = 'entry',
  ready,
  failed,
  hasReview,
  canStart,
  started = false,
  start,
}: {
  intentKey?: string
  ready: boolean
  failed: boolean
  hasReview: boolean
  canStart: boolean
  started?: boolean
  start: () => Promise<void>
}) => {
  const focused = useIsFocused()
  const [intent, setIntent] = useState({
    key: intentKey,
    consumed: false,
    wasFocused: focused,
    calculate: false,
  })
  const executed = useRef<string | null>(null)

  if (intent.key !== intentKey) {
    setIntent({ key: intentKey, consumed: false, wasFocused: false, calculate: false })
  } else if (!intent.consumed) {
    const stopped = (!focused && intent.wasFocused) || failed || AppState.currentState !== 'active'

    if (stopped || (focused && ready && (hasReview || canStart))) {
      setIntent({
        ...intent,
        consumed: true,
        calculate: !stopped && !hasReview,
        wasFocused: focused,
      })
    } else if (focused && !intent.wasFocused) {
      setIntent({ ...intent, wasFocused: true })
    }
  } else if (started && intent.calculate) {
    setIntent({ ...intent, calculate: false })
  }

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        setIntent(value => ({ ...value, consumed: true, calculate: false }))
      }
    })

    return () => subscription.remove()
  }, [])

  useEffect(() => {
    if (
      intent.key === intentKey &&
      intent.calculate &&
      executed.current !== intentKey &&
      focused &&
      !failed
    ) {
      executed.current = intentKey
      void start()
    }
  }, [intent.key, intent.calculate, intentKey, focused, failed, start])

  return { pending: !intent.consumed || intent.calculate }
}
