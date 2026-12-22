import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import scheduleAfterPaint from '@/utils/scheduleAfterPaint'

type ImportSnapshot = {
  pgn: string
  name: string
  whitePlayer: string
  blackPlayer: string
}

const useImportSubmission = ({
  owner,
  ready,
  commit,
  onCommitted,
}: {
  owner: string
  ready: boolean
  commit: (snapshot: ImportSnapshot) => boolean
  onCommitted: () => void
}) => {
  const [busy, setBusy] = useState(false)

  const pending = useRef<{ cancel: () => void } | null>(null)
  const latest = useRef({ owner, ready, commit, onCommitted })

  const cancel = useCallback(() => {
    pending.current?.cancel()
    pending.current = null
    setBusy(false)
  }, [])

  useLayoutEffect(() => {
    if (latest.current.owner !== owner || !ready) {
      cancel()
    }

    latest.current = { owner, ready, commit, onCommitted }
  }, [owner, ready, commit, onCommitted, cancel])

  useLayoutEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        cancel()
      }
    })

    return () => {
      pending.current?.cancel()
      pending.current = null
      subscription.remove()
    }
  }, [cancel])

  const submit = (snapshot: ImportSnapshot) => {
    if (
      pending.current ||
      latest.current.owner !== owner ||
      !latest.current.ready ||
      AppState.currentState !== 'active'
    ) {
      return
    }

    const submitted = { ...snapshot }
    const work = { cancel: () => {}, started: false }

    pending.current = work
    setBusy(true)
    work.cancel = scheduleAfterPaint(() => {
      const current = latest.current

      if (
        pending.current !== work ||
        work.started ||
        current.owner !== owner ||
        !current.ready ||
        AppState.currentState !== 'active'
      ) {
        return
      }

      work.started = true

      if (current.commit(submitted)) {
        current.onCommitted()
      } else {
        cancel()
      }
    })
  }

  return { busy, submit, cancel }
}

export default useImportSubmission
