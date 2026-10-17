import { useMemo } from 'react'

import { useBoardCommands } from '@/hooks/data/useBoardCommands'
import { useDatabaseMutation } from '@/hooks/data/useDatabaseMutation'
import type { BoardRecord } from '@/types/boards'
import type { Preferences } from '@/types/settings'
import { getBoardPosition } from '@/utils/chess/position'
import { isFinishedBoard } from '@/utils/chess/status'

import { useBoardAnalysis } from './useBoardAnalysis'
import { useBoardInteraction } from './useBoardInteraction'

export const useBoardController = (board: BoardRecord, settings: Preferences) => {
  const commands = useBoardCommands()
  const mutation = useDatabaseMutation()
  const position = useMemo(() => getBoardPosition(board), [board])
  const readOnly = useMemo(() => isFinishedBoard(board), [board])
  const analysis = useBoardAnalysis(board, position.noLegalMoves, settings.analysisProfile)
  const interaction = useBoardInteraction(board, position)
  const { playMove } = interaction
  const { explanation } = analysis

  const changeCursor = (cursor: number) => {
    mutation.run(() => commands.setCursor(board.id, cursor))
  }

  const flipBoard = () => {
    const orientation = board.orientation === 'white' ? 'black' : 'white'

    mutation.run(() => commands.setOrientation(board.id, orientation))
  }

  const playSuggestedMove = (uci: string) => {
    const { identity, analysis: result } = analysis.snapshot

    if (
      !explanation?.lines.some(line => line.uci === uci) ||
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
    mutation,
    changeCursor,
    flipBoard,
    playSuggestedMove,
  }
}
