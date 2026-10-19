import { useState } from 'react'

import type { SharedPgnDraft } from '@/types/sharing'

const useImportDraft = (incoming: SharedPgnDraft | null) => {
  const [manual, setManual] = useState({ pgn: '', name: '' })
  const [shared, setShared] = useState<{ id: string; pgn: string; name: string } | null>(null)

  const draft = incoming
    ? shared?.id === incoming.id
      ? shared
      : { id: incoming.id, pgn: incoming.pgn, name: '' }
    : manual

  const setPgn = (pgn: string) => {
    if (incoming) {
      setShared({ id: incoming.id, pgn, name: draft.name })
    } else {
      setManual({ pgn, name: draft.name })
    }
  }

  const setName = (name: string) => {
    if (incoming) {
      setShared({ id: incoming.id, pgn: draft.pgn, name })
    } else {
      setManual({ pgn: draft.pgn, name })
    }
  }

  const dismiss = (committed: boolean) => {
    if (incoming) {
      setShared(null)
    } else if (committed) {
      setManual({ pgn: '', name: '' })
    }
  }

  return { ...draft, setPgn, setName, dismiss }
}

export default useImportDraft
