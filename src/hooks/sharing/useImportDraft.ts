import { useLayoutEffect, useRef, useState } from 'react'

import type { ParsedPgn } from '@/types/games'
import parsePgn from '@/utils/chess/game/pgn'
import { isChessyError } from '@/utils/errors/ChessyError'
import scheduleAfterPaint from '@/utils/scheduleAfterPaint'

type Draft = {
  pgn: string
  name: string
  whitePlayer?: string
  blackPlayer?: string
}

const useImportDraft = (enabled = true) => {
  const [draft, setDraft] = useState<Draft>({ pgn: '', name: '' })
  const [validationSession, setValidationSession] = useState({ enabled, active: true })

  if (validationSession.enabled !== enabled) {
    setValidationSession({ enabled, active: true })
  }

  const update = (changes: Partial<Draft>) => {
    setValidationSession((current) => ({ ...current, active: true }))
    setDraft((current) => ({ ...current, ...changes }))
  }

  const cancelValidation = useRef<(() => void) | null>(null)

  const dismiss = (committed: boolean) => {
    cancelValidation.current?.()
    setValidationSession((current) => ({ ...current, active: false }))

    if (committed) {
      setDraft({ pgn: '', name: '' })
    }
  }

  const owner = draft.pgn
  const [validated, setValidated] = useState<{
    owner: string
    parsed: ParsedPgn | null
    error: string | null
  } | null>(null)
  const pgn = draft.pgn
  const hasPgn = Boolean(pgn.trim())

  useLayoutEffect(() => {
    if (!enabled || !validationSession.active || !hasPgn) {
      return
    }

    let cancelled = false
    let cancelFrame: (() => void) | undefined
    const timer = setTimeout(() => {
      cancelFrame = scheduleAfterPaint(() => {
        if (cancelled) {
          return
        }

        try {
          const parsed = parsePgn(pgn)

          if (!cancelled) {
            setValidated({ owner, parsed, error: null })
          }
        } catch (error) {
          if (!cancelled) {
            setValidated({
              owner,
              parsed: null,
              error: (isChessyError(error) && error.userMessage) || 'Paste one valid PGN game.',
            })
          }
        }
      })
    }, 150)
    const cancel = () => {
      cancelled = true
      clearTimeout(timer)
      cancelFrame?.()
    }

    cancelValidation.current = cancel

    return cancel
  }, [enabled, validationSession.active, hasPgn, owner, pgn])

  const validation = hasPgn && validated?.owner === owner ? validated : null
  const validationPending = hasPgn && validation === null

  return {
    ...draft,
    whitePlayer: draft.whitePlayer ?? validation?.parsed?.whitePlayer ?? '',
    blackPlayer: draft.blackPlayer ?? validation?.parsed?.blackPlayer ?? '',
    canImport: Boolean(validation?.parsed) && !validationPending,
    validationPending,
    validationError: validation?.error ?? null,
    cancelValidation: () => cancelValidation.current?.(),
    setPgn: (pgn: string) => update({ pgn }),
    setName: (name: string) => update({ name }),
    setWhitePlayer: (whitePlayer: string) => update({ whitePlayer }),
    setBlackPlayer: (blackPlayer: string) => update({ blackPlayer }),
    dismiss,
  }
}

export default useImportDraft
