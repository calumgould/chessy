import { useIsFocused } from '@react-navigation/native'
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import { clampPly } from '@/utils/chess/history/ply'

type PlaybackStep = { from: number; to: number; autoplay: boolean; jump?: boolean }

const useReviewPlayback = (
  source: string,
  lastPly: number,
  blocked = false,
  initialPly = 0,
  onStep?: (step: PlaybackStep) => void,
  intervalMs = 500
) => {
  const focused = useIsFocused()

  const [foreground, setForeground] = useState(AppState.currentState === 'active')

  const startPly = clampPly(initialPly, lastPly)

  const [state, setState] = useState({
    source,
    ply: startPly,
    playing: false,
    animateMoves: false,
  })

  const current = useRef(state)

  const owner = useRef({ source, focused, foreground, blocked, onStep })

  useLayoutEffect(() => {
    owner.current = { source, focused, foreground, blocked, onStep }
    current.current = state
  })

  if (state.source !== source) {
    const next = { source, ply: startPly, playing: false, animateMoves: false }

    setState(next)
  } else if ((state.playing || state.animateMoves) && (!focused || !foreground || blocked)) {
    const next = { ...state, playing: false, animateMoves: false }

    setState(next)
  }

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (next) => {
      owner.current.foreground = next === 'active'
      setForeground(next === 'active')

      if (next !== 'active') {
        current.current = { ...current.current, playing: false, animateMoves: false }
        setState(current.current)
      }
    })

    return () => subscription.remove()
  }, [])

  useEffect(() => {
    if (!state.playing || !focused || !foreground || blocked || state.source !== source) {
      return
    }

    let pending = true

    const timer = setTimeout(() => {
      if (!pending) {
        return
      }

      pending = false

      const value = current.current
      const latest = owner.current

      if (
        value.source !== source ||
        !value.playing ||
        latest.source !== source ||
        !latest.focused ||
        !latest.foreground ||
        latest.blocked
      ) {
        return
      }

      const ply = Math.min(lastPly, value.ply + 1)

      current.current = {
        ...value,
        ply,
        playing: ply < lastPly,
        animateMoves: ply - value.ply === 1,
      }

      setState(current.current)

      if (ply !== value.ply) {
        latest.onStep?.({ from: value.ply, to: ply, autoplay: true })
      }
    }, intervalMs)

    return () => {
      pending = false
      clearTimeout(timer)
    }
  }, [
    state.ply,
    state.playing,
    state.source,
    focused,
    foreground,
    blocked,
    source,
    lastPly,
    intervalMs,
  ])

  const select = useCallback(
    (ply: number, jump = false) => {
      const latest = owner.current

      if (latest.source !== source || !latest.focused || !latest.foreground || latest.blocked) {
        return
      }

      const from = current.current.ply
      const to = clampPly(ply, lastPly)

      current.current = {
        source,
        ply: to,
        playing: false,
        animateMoves: !jump && Math.abs(to - from) === 1,
      }

      setState(current.current)

      if (from !== to) {
        latest.onStep?.({ from, to, autoplay: false, jump })
      }
    },
    [source, lastPly]
  )

  const step = useCallback((direction: -1 | 1) => select(current.current.ply + direction), [select])

  const pause = useCallback(() => {
    current.current = { ...current.current, playing: false }
    setState(current.current)
  }, [])

  const toggle = () => {
    const latest = owner.current

    if (latest.source !== source || !latest.focused || !latest.foreground || latest.blocked) {
      return
    }

    const value = current.current

    current.current = {
      source,
      ply: value.ply === lastPly ? 0 : value.ply,
      playing: !value.playing && lastPly > 0,
      animateMoves: value.ply !== lastPly && value.animateMoves,
    }

    setState(current.current)
  }

  return {
    ply: state.source === source ? state.ply : startPly,
    playing: state.playing && focused && foreground && !blocked,
    animateMoves:
      state.source === source && state.animateMoves && focused && foreground && !blocked,
    select,
    step,
    pause,
    toggle,
  }
}

export default useReviewPlayback
