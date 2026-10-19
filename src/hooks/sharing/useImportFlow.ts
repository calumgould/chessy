import { useCallback, useEffect, useRef, useState } from 'react'

import type { SharedPgnDraft } from '@/types/sharing'

type ImportFlow =
  | { mode: 'idle' | 'add' | 'manual' | 'review'; shared: null }
  | { mode: 'shared'; shared: SharedPgnDraft }

const useImportFlow = (
  incoming: SharedPgnDraft | null,
  ready: boolean,
  acknowledge: (id: string) => void
) => {
  const current = useRef<ImportFlow>({ mode: 'idle', shared: null })

  const [flow, setFlow] = useState<ImportFlow>({ mode: 'idle', shared: null })

  const selected = useRef<'board' | 'import' | 'review' | null>(null)

  const update = useCallback((next: ImportFlow) => {
    current.current = next
    setFlow(next)
  }, [])

  useEffect(() => {
    if (ready && incoming && current.current.mode === 'idle') {
      update({ mode: 'shared', shared: incoming })
    }
  }, [incoming, ready, flow.mode, update])

  const openAdd = () => {
    if (ready && current.current.mode === 'idle') {
      update({ mode: 'add', shared: null })
    }
  }

  const selectAdd = (destination: 'board' | 'import' | 'review') => {
    if (current.current.mode !== 'add' || selected.current) {
      return false
    }

    selected.current = destination

    return true
  }

  const dismissAdd = () => {
    if (current.current.mode !== 'add') {
      return null
    }

    const destination = selected.current

    selected.current = null
    update({
      mode: destination === 'import' ? 'manual' : destination === 'review' ? 'review' : 'idle',
      shared: null,
    })

    return destination
  }

  const dismissImport = () => {
    if (current.current.mode !== 'manual' && current.current.mode !== 'shared') {
      return
    }

    if (current.current.shared) {
      acknowledge(current.current.shared.id)
    }

    update({ mode: 'idle', shared: null })
  }

  const dismissReview = () => {
    if (current.current.mode === 'review') {
      update({ mode: 'idle', shared: null })
    }
  }

  return { ...flow, openAdd, selectAdd, dismissAdd, dismissImport, dismissReview }
}

export default useImportFlow
