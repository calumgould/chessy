import { useMemo, useState } from 'react'

import type { SharedPgnDraft } from '@/types/sharing'
import parsePgn from '@/utils/chess/game/pgn'
import { isChessyError } from '@/utils/errors/ChessyError'

type Draft = {
  pgn: string
  name: string
  whitePlayer?: string
  blackPlayer?: string
}

const useImportDraft = (incoming: SharedPgnDraft | null) => {
  const [manual, setManual] = useState<Draft>({ pgn: '', name: '' })
  const [shared, setShared] = useState<(Draft & { id: string }) | null>(null)

  const draft: Draft & { id?: string } = incoming
    ? shared?.id === incoming.id
      ? shared
      : { id: incoming.id, pgn: incoming.pgn, name: '' }
    : manual

  const update = (changes: Partial<Draft>) => {
    if (incoming) {
      setShared(current => ({
        ...(current?.id === incoming.id ? current : draft),
        ...changes,
        id: incoming.id,
      }))
    } else {
      setManual(current => ({ ...current, ...changes }))
    }
  }

  const dismiss = (committed: boolean) => {
    if (incoming) {
      setShared(null)
    } else if (committed) {
      setManual({ pgn: '', name: '' })
    }
  }

  const validation = useMemo(() => {
    if (!draft.pgn.trim()) {
      return { parsed: null, error: null }
    }

    try {
      return { parsed: parsePgn(draft.pgn), error: null }
    } catch (error) {
      return {
        parsed: null,
        error: (isChessyError(error) && error.userMessage) || 'Paste one valid PGN game.',
      }
    }
  }, [draft.pgn])

  return {
    ...draft,
    whitePlayer: draft.whitePlayer ?? validation.parsed?.whitePlayer ?? '',
    blackPlayer: draft.blackPlayer ?? validation.parsed?.blackPlayer ?? '',
    canImport: validation.error === null && Boolean(draft.pgn.trim()),
    validationError: validation.error,
    setPgn: (pgn: string) => update({ pgn }),
    setName: (name: string) => update({ name }),
    setWhitePlayer: (whitePlayer: string) => update({ whitePlayer }),
    setBlackPlayer: (blackPlayer: string) => update({ blackPlayer }),
    dismiss,
  }
}

export default useImportDraft
