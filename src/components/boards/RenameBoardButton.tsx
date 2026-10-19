import { useState } from 'react'
import { View } from 'react-native'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { Dialog, Portal, Text, TextInput } from 'react-native-paper'

import Button from '@/components/common/Button'
import ErrorView from '@/components/common/ErrorView'
import IconButton from '@/components/common/IconButton'
import LoadingView from '@/components/common/LoadingView'
import VectorIcon from '@/components/common/VectorIcon'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardPlayers } from '@/types/boards'
import { type LoadState } from '@/types/database'

type Props = {
  board: LoadState<({ id: string; name: string } & BoardPlayers) | null> & { retry: () => void }
}

const RenameBoardButton = ({ board }: Props) => {
  const { colors } = useAppTheme()

  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()

  const [visible, setVisible] = useState(false)
  const [boardId, setBoardId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [whitePlayer, setWhitePlayer] = useState('')
  const [blackPlayer, setBlackPlayer] = useState('')

  const canEdit = board.status === 'ready' && !!board.data && board.data.id === boardId

  const openRename = () => {
    databaseMutation.clearError()
    setName(board.data?.name ?? '')
    setWhitePlayer(board.data?.whitePlayer ?? '')
    setBlackPlayer(board.data?.blackPlayer ?? '')
    setBoardId(board.data?.id ?? null)
    setVisible(true)
  }

  const saveName = () => {
    if (!canEdit || !boardId || !name.trim()) {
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
        testID='rename-board'
        disabled={board.status === 'ready' && !board.data}
        iconColor={colors.onSurface}
        size={24}
        style={{ margin: 0, width: 44, height: 44 }}
        icon={({ color, size }) => <VectorIcon name='pencil-outline' color={color} size={size} />}
        onPress={openRename}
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

                  {board.data && boardId === null && (
                    <Button onPress={openRename}>Edit {board.data.name}</Button>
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
      </Portal>
    </>
  )
}

export default RenameBoardButton
