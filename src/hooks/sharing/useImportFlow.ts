import { useCallback, useRef, useState } from 'react'

type ImportFlow = { mode: 'idle' | 'add' | 'manual' | 'review' }

const useImportFlow = (ready: boolean) => {
  const current = useRef<ImportFlow>({ mode: 'idle' })

  const [flow, setFlow] = useState<ImportFlow>({ mode: 'idle' })

  const selected = useRef<'board' | 'import' | 'review' | null>(null)

  const update = useCallback((next: ImportFlow) => {
    current.current = next
    setFlow(next)
  }, [])

  const openAdd = () => {
    if (ready && current.current.mode === 'idle') {
      update({ mode: 'add' })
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
    })

    return destination
  }

  const dismissImport = () => {
    if (current.current.mode !== 'manual') {
      return
    }

    update({ mode: 'idle' })
  }

  const dismissReview = () => {
    if (current.current.mode === 'review') {
      update({ mode: 'idle' })
    }
  }

  return { ...flow, openAdd, selectAdd, dismissAdd, dismissImport, dismissReview }
}

export default useImportFlow
