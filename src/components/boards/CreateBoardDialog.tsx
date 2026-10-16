import { useState } from 'react'
import { Button, Dialog, Portal, Text, TextInput } from 'react-native-paper'

import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { useBoardCommands } from '@/hooks/data/useBoardCommands'
import { useBoardSummaries } from '@/hooks/data/useBoardSummaries'
import { useDatabaseMutation } from '@/hooks/data/useDatabaseMutation'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'

type Props = {
  onDismiss: () => void
  onCreated: () => void
}

export const CreateBoardDialog = ({ onDismiss, onCreated }: Props) => {
  const { colors } = useAppTheme()

  const summaries = useBoardSummaries()
  const commands = useBoardCommands()
  const mutation = useDatabaseMutation()

  const [draft, setDraft] = useState<string | null>(null)
  const name = draft ?? (summaries.status === 'ready' ? `Board ${summaries.data.length + 1}` : '')

  const createBoard = () => {
    if (!name.trim()) {
      return
    }

    if (mutation.run(() => commands.createBoard(name)).ok) {
      onCreated()
    }
  }

  return (
    <Portal>
      <Dialog visible dismissable={false} onDismiss={onDismiss} testID='board-dialog'>
        <Dialog.Title>New board</Dialog.Title>

        {summaries.status !== 'ready' ? (
          <>
            <Dialog.Content>
              <DatabaseReadStatus
                status={summaries.status}
                retry={summaries.retry}
                subject='your boards'
              />
            </Dialog.Content>

            <Dialog.Actions>
              <Button testID='dialog-cancel' onPress={onDismiss}>
                Cancel
              </Button>
            </Dialog.Actions>
          </>
        ) : (
          <>
            <Dialog.Content>
              <TextInput
                mode='outlined'
                label='Board name'
                value={name}
                onChangeText={setDraft}
                autoFocus
                selectTextOnFocus
                testID='board-name'
                onSubmitEditing={createBoard}
              />

              {mutation.error && (
                <Text accessibilityRole='alert' style={{ color: colors.error }}>
                  {mutation.error}
                </Text>
              )}
            </Dialog.Content>

            <Dialog.Actions>
              <Button testID='dialog-cancel' onPress={onDismiss}>
                Cancel
              </Button>

              <Button
                testID='confirm-board-name'
                disabled={!name.trim()}
                onPress={createBoard}
                mode='contained'
                buttonColor={colors.primary}
                textColor={colors.onPrimary}
                contentStyle={{ minHeight: 48, paddingHorizontal: Dimens.spacing.small }}
                labelStyle={{ fontWeight: '800' }}
                style={{
                  borderRadius: Dimens.layout.cornerRadius / 2,
                  borderTopWidth: name.trim() ? 1 : 0,
                  borderTopColor: colors.onPrimaryContainer,
                  borderBottomWidth: name.trim() ? 3 : 0,
                  borderBottomColor: colors.primaryEdge,
                  boxShadow: name.trim()
                    ? [
                        {
                          offsetX: 0,
                          offsetY: 3,
                          blurRadius: 4,
                          color: colors.surfaceInset,
                        },
                      ]
                    : [],
                }}
              >
                Create board
              </Button>
            </Dialog.Actions>
          </>
        )}
      </Dialog>
    </Portal>
  )
}
