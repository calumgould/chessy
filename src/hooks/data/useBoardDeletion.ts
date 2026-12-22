import { useEffect, useRef, useState } from 'react'

import scheduleAfterPaint from '@/utils/scheduleAfterPaint'

const useBoardDeletion = (
  boards: readonly { id: string }[] | undefined,
  commit: (id: string) => boolean
) => {
  const [hiddenIds, setHiddenIds] = useState<string[]>([])

  const pending = useRef(new Map<string, { cancel: () => void; started: boolean }>())
  const mounted = useRef(true)

  useEffect(() => {
    if (!boards) {
      return
    }

    for (const [id, work] of pending.current) {
      if (!boards.some((board) => board.id === id)) {
        work.cancel()
        pending.current.delete(id)
      }
    }

    setHiddenIds((previous) => {
      const next = previous.filter((id) => pending.current.has(id))

      return next.length === previous.length ? previous : next
    })
  }, [boards])

  useEffect(() => {
    mounted.current = true

    return () => {
      mounted.current = false
    }
  }, [])

  const remove = (id: string) => {
    if (!boards?.some((board) => board.id === id) || pending.current.has(id)) {
      return
    }

    const work = { cancel: () => {}, started: false }

    pending.current.set(id, work)
    setHiddenIds((previous) => [...previous, id])
    work.cancel = scheduleAfterPaint(() => {
      if (pending.current.get(id) !== work || work.started) {
        return
      }

      work.started = true

      if (!commit(id)) {
        pending.current.delete(id)

        if (mounted.current) {
          setHiddenIds((previous) => previous.filter((hidden) => hidden !== id))
        }
      }
    })
  }

  return { hiddenIds, remove }
}

export default useBoardDeletion
