import { useIsFocused } from '@react-navigation/native'
import { useCallback, useEffect, useState } from 'react'
import { AppState } from 'react-native'

export const useReviewPlayback = (
  source: string,
  length: number,
  blocked = false,
  initialPly = 0
) => {
  const focused = useIsFocused()
  const [foreground, setForeground] = useState(AppState.currentState === 'active')
  const startPly = Math.max(0, Math.min(length, initialPly))
  const [state, setState] = useState({ source, ply: startPly, playing: false })

  if (state.source !== source) {
    setState({ source, ply: startPly, playing: false })
  } else if (state.playing && (!focused || !foreground || blocked)) {
    setState({ ...state, playing: false })
  }

  useEffect(() => {
    const subscription = AppState.addEventListener('change', next => {
      setForeground(next === 'active')

      if (next !== 'active') {
        setState(value => ({ ...value, playing: false }))
      }
    })

    return () => subscription.remove()
  }, [])

  useEffect(() => {
    if (!state.playing || !focused || !foreground || blocked || state.source !== source) {
      return
    }

    const timer = setInterval(() => {
      setState(value => {
        if (value.source !== source || !value.playing) {
          return value
        }

        const ply = Math.min(length, value.ply + 1)

        return { ...value, ply, playing: ply < length }
      })
    }, 500)

    return () => clearInterval(timer)
  }, [state.playing, state.source, focused, foreground, blocked, source, length])

  const select = useCallback(
    (ply: number) => {
      setState({ source, ply: Math.max(0, Math.min(length, ply)), playing: false })
    },
    [source, length]
  )
  const pause = useCallback(() => setState(value => ({ ...value, playing: false })), [])
  const toggle = () => {
    if (!focused || !foreground || blocked) {
      return
    }

    setState(value => ({
      source,
      ply: value.ply === length ? 0 : value.ply,
      playing: !value.playing && length > 0,
    }))
  }

  return {
    ply: state.source === source ? state.ply : startPly,
    playing: state.playing && focused && foreground && !blocked,
    select,
    pause,
    toggle,
  }
}
