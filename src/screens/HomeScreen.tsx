import { SectionList } from '@legendapp/list/section-list'
import { useState } from 'react'
import { View } from 'react-native'
import { Button, Dialog, Portal, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import { BoardListItem } from '@/components/boards/BoardListItem'
import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { EmptyView } from '@/components/common/EmptyView'
import { useBoardCommands } from '@/hooks/data/useBoardCommands'
import { useBoardSummaries } from '@/hooks/data/useBoardSummaries'
import { useDatabaseMutation } from '@/hooks/data/useDatabaseMutation'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { BoardSummary } from '@/types/boards'
import type { BoardsScreenProps } from '@/types/navigation'

export const HomeScreen = ({ navigation }: BoardsScreenProps) => {
  const { colors } = useAppTheme()

  const summaries = useBoardSummaries()
  const commands = useBoardCommands()
  const mutation = useDatabaseMutation()

  const [edit, setEdit] = useState<BoardSummary | null>(null)

  if (summaries.status !== 'ready') {
    return (
      <SafeAreaView
        edges={['left', 'right']}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <DatabaseReadStatus
          status={summaries.status}
          retry={summaries.retry}
          subject='your boards'
        />

        {edit && (
          <Button testID='dialog-cancel' onPress={() => setEdit(null)}>
            Cancel editing
          </Button>
        )}
      </SafeAreaView>
    )
  }

  const boards = summaries.data.map((board, index) => ({ board, index }))
  const sections = [
    {
      key: 'in-progress',
      title: 'In progress',
      data: boards.filter(item => !item.board.completed),
    },
    { key: 'completed', title: 'Completed', data: boards.filter(item => item.board.completed) },
  ].filter(section => section.data.length > 0)

  const confirmDelete = (board: BoardSummary) => {
    mutation.clearError()
    setEdit(board)
  }

  const openBoard = (board: BoardSummary) => {
    if (mutation.run(() => commands.activateBoard(board.id)).ok) {
      navigation.navigate('AnalysisBoard', undefined, { pop: true })
    }
  }

  const deleteBoard = () => {
    if (!edit) {
      return
    }

    if (mutation.run(() => commands.deleteBoard(edit.id)).ok) {
      setEdit(null)
    }
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <SectionList
        sections={sections}
        renderSectionHeader={({ section }) => (
          <Text
            accessibilityRole='header'
            variant='titleMedium'
            style={{ color: colors.onSurfaceVariant, paddingVertical: Dimens.spacing.small }}
          >
            {section.title}
          </Text>
        )}
        renderItem={({ item }) => (
          <BoardListItem
            board={item.board}
            index={item.index}
            onOpen={openBoard}
            onDelete={confirmDelete}
          />
        )}
        keyExtractor={item => item.board.id}
        stickySectionHeadersEnabled={false}
        recycleItems={false}
        contentInsetAdjustmentBehavior='automatic'
        keyboardShouldPersistTaps='handled'
        style={{
          flex: 1,
          width: '100%',
          maxWidth: Dimens.layout.contentWidth,
          alignSelf: 'center',
        }}
        contentContainerStyle={{ padding: Dimens.spacing.medium }}
        ItemSeparatorComponent={() => (
          <View style={{ height: 1, backgroundColor: colors.outlineVariant }} />
        )}
        ListEmptyComponent={
          <EmptyView title='No boards yet' description='Use + to create a board.' />
        }
        ListFooterComponent={
          <View style={{ marginTop: Dimens.spacing.medium }}>
            {mutation.error && !edit && (
              <Text accessibilityRole='alert' style={{ color: colors.error }}>
                {mutation.error}
              </Text>
            )}
          </View>
        }
      />

      <Portal>
        <Dialog visible={edit !== null} onDismiss={() => setEdit(null)} testID='board-dialog'>
          <Dialog.Title>Delete this board?</Dialog.Title>

          <Dialog.Content>
            {mutation.error && (
              <Text accessibilityRole='alert' style={{ color: colors.error }}>
                {mutation.error}
              </Text>
            )}

            <Text variant='bodyLarge'>
              “{edit?.name}” and its whole move history will be removed from this device. This
              cannot be undone.
            </Text>
          </Dialog.Content>

          <Dialog.Actions>
            <Button testID='dialog-cancel' onPress={() => setEdit(null)}>
              Cancel
            </Button>

            <Button
              testID='confirm-delete'
              mode='text'
              textColor={colors.error}
              onPress={deleteBoard}
            >
              Delete board
            </Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </SafeAreaView>
  )
}
