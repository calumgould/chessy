import { useMemo } from 'react'

import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import type { BoardRecord } from '@/types/boards'
import type { OnMoveFeedback } from '@/types/feedback'
import type { Preferences } from '@/types/settings'
import { getOppositeOrientation } from '@/utils/chess/board/orientation'
import { getBoardPosition } from '@/utils/chess/board/position'
import { isGameCompleted } from '@/utils/chess/board/status'
import { cursorFeedback } from '@/utils/chess/history/moveFeedback'

import useBoardAnalysis from './useBoardAnalysis'
import useBoardInteraction from './useBoardInteraction'

const useBoardController = (
  board: BoardRecord,
  settings: Preferences,
  feedback: OnMoveFeedback
) => {
  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()

  const position = useMemo(() => getBoardPosition(board), [board])
  const readOnly = useMemo(() => isGameCompleted(board), [board])

  const analysis = useBoardAnalysis(board, position.noLegalMoves, settings.analysisProfile)
  const interaction = useBoardInteraction(board, position, feedback)

  const { playMove } = interaction
  const { explanation } = analysis

  const changeCursor = (cursor: number, jump = false) => {
    const result = databaseMutation.run(() => commands.setCursor(board.id, cursor))

    if (result.ok && result.value) {
      const event = cursorFeedback(board.moves, board.cursor, cursor, jump)

      if (event) {
        feedback(event)
      }
    }
  }

  const completeGame = () => {
    if (!position.checkmate || board.cursor !== board.moves.length || readOnly) {
      return
    }

    databaseMutation.run(() =>
      commands.confirmCheckmate({ boardId: board.id, positionKey: position.positionKey })
    )
  }

  const flipBoard = () => {
    const orientation = getOppositeOrientation(board.orientation)

    databaseMutation.run(() => commands.setOrientation(board.id, orientation))
  }

  const playSuggestedMove = (uci: string) => {
    const { identity, analysis: result } = analysis.snapshot

    if (
      !explanation ||
      ![...explanation.lines, ...explanation.gradedMoves].some((line) => line.uci === uci) ||
      !identity ||
      identity.boardId !== board.id ||
      identity.positionKey !== position.positionKey ||
      result?.boardId !== identity.boardId ||
      result?.positionKey !== identity.positionKey ||
      result?.requestId !== identity.requestId ||
      position.noLegalMoves ||
      readOnly
    ) {
      return
    }

    playMove(uci, identity)
  }

  return {
    position,
    readOnly,
    analysis,
    interaction,
    databaseMutation,
    changeCursor,
    completeGame,
    flipBoard,
    playSuggestedMove,
  }
}

export default useBoardController
