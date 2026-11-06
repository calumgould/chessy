import { SectionList } from '@legendapp/list/section-list'
import { useState } from 'react'
import { View } from 'react-native'
import { Dialog, Portal, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import BoardListItem from '@/components/boards/BoardListItem'
import BoardListSectionHeader from '@/components/boards/BoardListSectionHeader'
import Button from '@/components/common/Button'
import EmptyView from '@/components/common/EmptyView'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useBoardDeletion from '@/hooks/data/useBoardDeletion'
import useBoardSummaries from '@/hooks/data/useBoardSummaries'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardSummary } from '@/types/boards'
import type { BoardsScreenProps } from '@/types/navigation'

const HomeScreen = ({ navigation }: BoardsScreenProps) => {
  const { colors } = useAppTheme()

  const summaries = useBoardSummaries()
  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()
  const deletion = useBoardDeletion(
    summaries.data,
    id => databaseMutation.run(() => commands.deleteBoard(id)).ok
  )

  const [edit, setEdit] = useState<BoardSummary | null>(null)

  if (summaries.status === 'error') {
    return (
      <SafeAreaView
        edges={['left', 'right']}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <ErrorView onRetry={summaries.retry} />

        {edit ? (
          <Button testID='dialog-cancel' onPress={() => setEdit(null)}>
            Cancel editing
          </Button>
        ) : null}
      </SafeAreaView>
    )
  }

  if (summaries.status !== 'ready') {
    return (
      <SafeAreaView
        edges={['left', 'right']}
        style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}
      >
        <LoadingView
          illustration='loading-boards'
          title='Loading boards…'
          description='Reading your saved boards.'
        />

        {edit ? (
          <Button testID='dialog-cancel' onPress={() => setEdit(null)}>
            Cancel editing
          </Button>
        ) : null}
      </SafeAreaView>
    )
  }

  const boards = summaries.data
    .filter(board => !deletion.hiddenIds.includes(board.id))
    .map((board, index) => ({ board, index }))
  const sections = [
    {
      key: 'in-progress',
      title: 'In progress',
      data: boards.filter(item => !item.board.completed),
    },
    { key: 'completed', title: 'Completed', data: boards.filter(item => item.board.completed) },
  ].filter(section => section.data.length > 0)

  const confirmDelete = (board: BoardSummary) => {
    databaseMutation.clearError()
    setEdit(board)
  }

  const openBoard = (board: BoardSummary) => {
    if (databaseMutation.run(() => commands.activateBoard(board.id)).ok) {
      navigation.navigate('AnalysisBoard', undefined, { pop: true })
    }
  }

  const deleteBoard = () => {
    if (!edit) {
      return
    }

    deletion.remove(edit.id)
    setEdit(null)
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <SectionList
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        sections={sections}
        renderSectionHeader={({ section }) => (
          <View style={{ paddingBottom: Dimens.padding.small }}>
            <BoardListSectionHeader
              title={section.title}
              count={section.data.length}
              icon={section.key === 'completed' ? 'check-circle-outline' : 'clock-outline'}
            />
          </View>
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
          maxWidth: Dimens.contentWidth,
          alignSelf: 'center',
        }}
        contentContainerStyle={{ padding: Dimens.padding.medium }}
        ItemSeparatorComponent={() => <View style={{ height: Dimens.margin.small }} />}
        SectionSeparatorComponent={() => <View style={{ height: Dimens.margin.small }} />}
        ListEmptyComponent={
          <EmptyView
            illustration='board'
            title='No boards yet'
            description='Press + to create a board or import a PGN.'
          />
        }
      />

      <Portal>
        <Dialog visible={edit !== null} onDismiss={() => setEdit(null)} testID='board-dialog'>
          <Dialog.Title>Delete this board?</Dialog.Title>

          <Dialog.Content>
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

export default HomeScreen
