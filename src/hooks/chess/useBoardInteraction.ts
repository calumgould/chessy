import { useFocusEffect } from '@react-navigation/native'
import type { OnSquareActivate } from '@vibechess/chessboard-native'
import { useCallback, useMemo, useState } from 'react'

import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import type { EngineIdentity } from '@/types/analysis'
import type { BoardLegalMove, BoardPosition, BoardRecord, Promotion } from '@/types/boards'
import type { OnMoveFeedback } from '@/types/feedback'
import { isGameCompleted } from '@/utils/chess/board/status'

const useBoardInteraction = (
  board: BoardRecord | null,
  position: BoardPosition | null,
  onFeedback?: OnMoveFeedback
) => {
  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()

  const [selection, setSelection] = useState<{ identity: string; square: string } | null>(null)
  const [promotion, setPromotion] = useState<{
    identity: string
    moves: BoardLegalMove[]
  } | null>(null)

  const readOnly = useMemo(() => (board ? isGameCompleted(board) : true), [board])

  const identity = board && position && !readOnly ? `${board.id}:${position.positionKey}` : ''

  if (selection && selection.identity !== identity) {
    setSelection(null)
  }

  if (promotion && promotion.identity !== identity) {
    setPromotion(null)
  }

  useFocusEffect(
    useCallback(
      () => () => {
        setSelection(null)
        setPromotion(null)
      },
      []
    )
  )

  const selected = selection?.identity === identity ? selection.square : null

  const targets =
    position?.legalMoves.filter((move) => move.from === selected).map((move) => move.to) ?? []

  const promotionMoves = promotion?.identity === identity ? promotion.moves : []

  const playMove = (uci: string, analyzedIdentity?: EngineIdentity) => {
    if (!board || !position || readOnly) {
      return
    }

    const result = databaseMutation.run(() =>
      commands.playMove({
        boardId: analyzedIdentity?.boardId ?? board.id,
        positionKey: analyzedIdentity?.positionKey ?? position.positionKey,
        uci,
      })
    )

    if (result.ok) {
      onFeedback?.({ sound: result.value, haptic: true })
      setSelection(null)
      setPromotion(null)
    }
  }

  const pressSquare = (square: string) => {
    if (!position || readOnly) {
      return
    }

    if (promotionMoves.length) {
      return
    }

    const candidates = position.legalMoves.filter(
      (move) => move.from === selected && move.to === square
    )

    if (candidates.length > 0) {
      if (candidates.some((move) => move.promotion)) {
        setPromotion({ identity, moves: candidates })
      } else {
        playMove(candidates[0].uci)
      }

      return
    }

    const selectableMove = position.legalMoves.find((move) => move.from === square)

    setSelection(
      selectableMove && selected !== square ? { identity, square: selectableMove.from } : null
    )
  }

  const activateSquare: OnSquareActivate = (intent) => {
    if (intent.action === 'clear-selection') {
      setSelection(null)
    } else {
      pressSquare(intent.square)
    }
  }

  const promote = (piece: Promotion) => {
    const candidate = promotionMoves.find((move) => move.promotion === piece)

    if (candidate) {
      playMove(candidate.uci)
    }
  }

  const cancelPromotion = () => {
    setPromotion(null)
  }

  return {
    error: databaseMutation.error,
    selected,
    targets,
    promotionVisible: promotionMoves.length > 0,
    activateSquare,
    playMove,
    promote,
    cancelPromotion,
  }
}

export default useBoardInteraction
