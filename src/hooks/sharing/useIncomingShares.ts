import { useCallback, useEffect, useRef, useState } from 'react'

import type {
  DeleteSharedFile,
  IncomingShare,
  ReadSharedFile,
  SharedPgnDraft,
} from '@/types/sharing'
import { normalizeIncomingPgn, shareDeliveryId } from '@/utils/sharing/incomingPgn'

const useIncomingShares = (
  source: {
    hasShareIntent: boolean
    shareIntent: IncomingShare
    error: string | null
    resetShareIntent: () => void
  },
  url: string | null,
  readFile: ReadSharedFile,
  deleteFile: DeleteSharedFile
) => {
  const pending = useRef<{ id: string; generation: number; draft: SharedPgnDraft | null }[]>([])
  const sequence = useRef(0)
  const seen = useRef<string[]>([])
  const previous = useRef<IncomingShare | string | null>(null)
  const lifetime = useRef({ active: false })

  const [queue, setQueue] = useState<
    { id: string; generation: number; draft: SharedPgnDraft | null }[]
  >([])

  const { hasShareIntent, shareIntent, error, resetShareIntent } = source

  useEffect(() => {
    const owner = lifetime.current

    owner.active = true

    return () => {
      owner.active = false
    }
  }, [])

  useEffect(() => {
    if (!hasShareIntent && !error) {
      previous.current = null

      return
    }

    const receipt = error ?? shareIntent

    const resetReceipt = () => {
      try {
        resetShareIntent()
      } catch {
        console.warn('Could not acknowledge the received share')
      }
    }

    if (previous.current === receipt || pending.current.length >= 4) {
      return
    }

    const id = shareDeliveryId(url, shareIntent, error)

    if (seen.current.includes(id)) {
      previous.current = receipt
      resetReceipt()

      return
    }

    const generation = ++sequence.current

    previous.current = receipt
    seen.current = [...seen.current.slice(-31), id]
    pending.current = [...pending.current, { id, generation, draft: null }]
    setQueue(pending.current)
    resetReceipt()

    const owner = lifetime.current

    const normalize = async () => {
      let draft: Omit<SharedPgnDraft, 'id'>

      try {
        draft = error
          ? { pgn: '', error: 'Could not receive this share. Export one PGN and share it again.' }
          : await normalizeIncomingPgn(shareIntent, readFile, deleteFile)
      } catch {
        draft = {
          pgn: '',
          error: 'Could not receive this share. Export one PGN and share it again.',
        }
      }

      if (!owner.active || !pending.current.some(item => item.generation === generation)) {
        return
      }

      pending.current = pending.current.map(item =>
        item.generation === generation ? { id, generation, draft: { id, ...draft } } : item
      )

      setQueue(pending.current)
    }

    void normalize()
  }, [
    hasShareIntent,
    shareIntent,
    error,
    resetShareIntent,
    url,
    readFile,
    deleteFile,
    queue.length,
  ])

  const acknowledge = useCallback((id: string) => {
    if (pending.current[0]?.id !== id) {
      return
    }

    pending.current = pending.current.slice(1)
    setQueue(pending.current)
  }, [])

  return { incoming: queue[0]?.draft ?? null, acknowledge }
}

export default useIncomingShares
