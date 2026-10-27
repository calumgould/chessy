import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { useFocusEffect } from '@react-navigation/native'
import { useCallback, useRef, useState } from 'react'
import { View } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { Dialog, Portal, Text, TextInput } from 'react-native-paper'

import Button from '@/components/common/Button'
import ErrorView from '@/components/common/ErrorView'
import IconButton from '@/components/common/IconButton'
import LoadingView from '@/components/common/LoadingView'
import VectorIcon from '@/components/common/VectorIcon'
import BoardActionsModal from '@/components/modals/BoardActionsModal'
import type useActiveBoard from '@/hooks/data/useActiveBoard'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardOrientation, ResignInput } from '@/types/boards'
import { positionKey } from '@/utils/chess/board/position'
import { isGameCompleted } from '@/utils/chess/board/status'
import formatLabel from '@/utils/formatLabel'

type Props = {
  board: ReturnType<typeof useActiveBoard>
}

const BoardActionsButton = ({ board }: Props) => {
  const { colors } = useAppTheme()

  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()

  const sheet = useRef<BottomSheetModal>(null)
  const presented = useRef(false)
  const focused = useRef(false)
  const pending = useRef<
    { type: 'rename'; boardId: string } | { type: 'resign'; input: ResignInput } | null
  >(null)

  const [confirmation, setConfirmation] = useState<ResignInput | null>(null)
  const [visible, setVisible] = useState(false)

  useFocusEffect(
    useCallback(() => {
      focused.current = true

      return () => {
        focused.current = false
        pending.current = null
        sheet.current?.dismiss()
        setVisible(false)
        setConfirmation(null)
      }
    }, [])
  )

  const [boardId, setBoardId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [whitePlayer, setWhitePlayer] = useState('')
  const [blackPlayer, setBlackPlayer] = useState('')

  const canEdit = board.status === 'ready' && !!board.data && board.data.id === boardId

  const openRename = () => {
    if (board.status !== 'ready' || !board.data || pending.current) return

    databaseMutation.clearError()
    setName(board.data?.name ?? '')
    setWhitePlayer(board.data?.whitePlayer ?? '')
    setBlackPlayer(board.data?.blackPlayer ?? '')
    setBoardId(board.data?.id ?? null)
    pending.current = { type: 'rename', boardId: board.data.id }

    if (presented.current) sheet.current?.dismiss()
  }

  const chooseSide = (resignedSide: BoardOrientation) => {
    if (
      board.status !== 'ready' ||
      !board.data ||
      pending.current ||
      board.data.cursor !== board.data.moves.length ||
      isGameCompleted(board.data)
    )
      return

    databaseMutation.clearError()
    pending.current = {
      type: 'resign',
      input: {
        boardId: board.data.id,
        positionKey: positionKey(board.data),
        resignedSide,
      },
    }

    if (presented.current) sheet.current?.dismiss()
  }

  const confirmResignation = () => {
    if (
      !focused.current ||
      board.status !== 'ready' ||
      !board.data ||
      board.data.id !== confirmation?.boardId ||
      isGameCompleted(board.data) ||
      board.data.cursor !== board.data.moves.length
    )
      return

    if (confirmation && databaseMutation.run(() => commands.resignBoard(confirmation)).ok) {
      setConfirmation(null)
    }
  }

  const saveName = () => {
    if (!focused.current || !canEdit || !boardId || !name.trim()) {
      return
    }

    if (
      databaseMutation.run(() =>
        commands.updateBoardDetails(boardId, name, { whitePlayer, blackPlayer })
      ).ok
    ) {
      setVisible(false)
    }
  }

  return (
    <>
      <IconButton
        disabled={board.status === 'ready' && !board.data}
        iconColor={colors.onSurface}
        size={24}
        style={{ margin: 0, width: 44, height: 44 }}
        icon={({ color, size }) => <VectorIcon name='dots-vertical' color={color} size={size} />}
        onPress={() => sheet.current?.present()}
      />

      <BoardActionsModal
        ref={sheet}
        board={board}
        onRename={openRename}
        onResign={chooseSide}
        onPresentedChange={value => {
          presented.current = value

          if (value && (pending.current || !focused.current)) sheet.current?.dismiss()
        }}
        onDismiss={() => {
          const action = pending.current

          pending.current = null

          if (!action || !focused.current) return

          const targetId = action.type === 'rename' ? action.boardId : action.input.boardId

          if (
            (board.data && board.data.id !== targetId) ||
            (board.status === 'ready' && !board.data)
          )
            return

          if (action.type === 'rename') {
            setVisible(true)
          } else {
            setConfirmation(action.input)
          }
        }}
      />

      <Portal>
        <KeyboardAvoidingView
          behavior='height'
          enabled={visible}
          pointerEvents='box-none'
          style={{ flex: 1 }}
        >
          <Dialog visible={visible} onDismiss={() => setVisible(false)} testID='board-dialog'>
            <Dialog.Title>Board details</Dialog.Title>

            <Dialog.Content>
              {board.status === 'error' ? (
                <ErrorView onRetry={board.retry} />
              ) : board.status !== 'ready' ? (
                <LoadingView />
              ) : (
                <>
                  {(!board.data || (boardId !== null && board.data.id !== boardId)) && (
                    <Text>This board is no longer selected or available.</Text>
                  )}

                  {boardId !== null && (
                    <View style={{ gap: Dimens.margin.medium }}>
                      <TextInput
                        mode='outlined'
                        label='Board name'
                        value={name}
                        onChangeText={setName}
                        disabled={!canEdit}
                        autoFocus
                        selectTextOnFocus
                        testID='board-name'
                      />

                      <TextInput
                        mode='outlined'
                        label='White player (optional)'
                        value={whitePlayer}
                        onChangeText={setWhitePlayer}
                        disabled={!canEdit}
                        autoCorrect={false}
                      />

                      <TextInput
                        mode='outlined'
                        label='Black player (optional)'
                        value={blackPlayer}
                        onChangeText={setBlackPlayer}
                        disabled={!canEdit}
                        autoCorrect={false}
                      />
                    </View>
                  )}
                </>
              )}

              {databaseMutation.error && (
                <Text style={{ color: colors.error }}>{databaseMutation.error}</Text>
              )}
            </Dialog.Content>

            <Dialog.Actions>
              <Button testID='dialog-cancel' onPress={() => setVisible(false)}>
                Cancel
              </Button>

              <Button
                testID='confirm-board-name'
                disabled={!canEdit || !name.trim()}
                onPress={saveName}
              >
                Save details
              </Button>
            </Dialog.Actions>
          </Dialog>
        </KeyboardAvoidingView>

        <Dialog visible={confirmation !== null} onDismiss={() => setConfirmation(null)}>
          <Dialog.Title>
            {confirmation ? `${formatLabel(confirmation.resignedSide)} resigns?` : 'Resign?'}
          </Dialog.Title>

          <Dialog.Content>
            <Text>
              {confirmation?.resignedSide === 'white' ? 'Black' : 'White'} wins. This ends the game
              and keeps all saved moves. You cannot undo resignation.
            </Text>

            {board.status === 'error' ? <ErrorView onRetry={board.retry} /> : null}

            {databaseMutation.error && (
              <Text style={{ color: colors.error }}>{databaseMutation.error}</Text>
            )}
          </Dialog.Content>

          <Dialog.Actions>
            <Button onPress={() => setConfirmation(null)}>Cancel</Button>

            <Button
              disabled={
                board.status !== 'ready' ||
                !board.data ||
                board.data.id !== confirmation?.boardId ||
                board.data.cursor !== board.data.moves.length ||
                isGameCompleted(board.data)
              }
              onPress={confirmResignation}
            >
              Confirm resignation
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  )
}

export default BoardActionsButton
