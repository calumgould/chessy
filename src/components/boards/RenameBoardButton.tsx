import { useState } from 'react'
import { Button, Dialog, IconButton, Portal, Text, TextInput } from 'react-native-paper'

import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { VectorIcon } from '@/components/common/VectorIcon'
import { useBoardCommands } from '@/hooks/data/useBoardCommands'
import { useDatabaseMutation } from '@/hooks/data/useDatabaseMutation'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { type LoadState } from '@/types/database'

type Props = {
  board: LoadState<{ id: string; name: string } | null> & { retry: () => void }
}

export const RenameBoardButton = ({ board }: Props) => {
  const { colors } = useAppTheme()
  const commands = useBoardCommands()
  const mutation = useDatabaseMutation()
  const [visible, setVisible] = useState(false)
  const [boardId, setBoardId] = useState<string | null>(null)
  const [name, setName] = useState('')
  const canEdit = board.status === 'ready' && !!board.data && board.data.id === boardId

  const openRename = () => {
    mutation.clearError()
    setName(board.data?.name ?? '')
    setBoardId(board.data?.id ?? null)
    setVisible(true)
  }

  const saveName = () => {
    if (!canEdit || !boardId || !name.trim()) {
      return
    }

    if (mutation.run(() => commands.renameBoard(boardId, name)).ok) {
      setVisible(false)
    }
  }

  return (
    <>
      <IconButton
        testID='rename-board'
        accessibilityLabel='Rename board'
        disabled={board.status === 'ready' && !board.data}
        iconColor={colors.onSurface}
        size={24}
        style={{ margin: 0, width: 44, height: 44 }}
        icon={({ color, size }) => <VectorIcon name='pencil-outline' color={color} size={size} />}
        onPress={openRename}
      />

      <Portal>
        <Dialog visible={visible} onDismiss={() => setVisible(false)} testID='board-dialog'>
          <Dialog.Title>Rename board</Dialog.Title>

          <Dialog.Content>
            {board.status !== 'ready' ? (
              <DatabaseReadStatus status={board.status} retry={board.retry} subject='board' />
            ) : !board.data || (boardId !== null && board.data.id !== boardId) ? (
              <Text accessibilityRole='alert'>This board is no longer selected or available.</Text>
            ) : boardId === null ? (
              <Button onPress={openRename}>Rename {board.data.name}</Button>
            ) : null}

            {mutation.error && (
              <Text accessibilityRole='alert' style={{ color: colors.error }}>
                {mutation.error}
              </Text>
            )}

            {boardId !== null && (
              <TextInput
                mode='outlined'
                label='Board name'
                value={name}
                onChangeText={setName}
                disabled={!canEdit}
                autoFocus
                selectTextOnFocus
                testID='board-name'
                onSubmitEditing={saveName}
              />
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
              Save name
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </>
  )
}
