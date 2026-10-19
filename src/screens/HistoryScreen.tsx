import { ScrollView } from 'react-native-gesture-handler'
import { SafeAreaView } from 'react-native-safe-area-context'

import MoveHistory from '@/components/chess/history/MoveHistory'
import EmptyView from '@/components/common/EmptyView'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import useMoveFeedback from '@/hooks/chess/useMoveFeedback'
import useActiveBoard from '@/hooks/data/useActiveBoard'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useSettings from '@/hooks/data/useSettings'
import Dimens from '@/theme/dimens'
import { cursorFeedback } from '@/utils/chess/history/moveFeedback'

const HistoryScreen = () => {
  const active = useActiveBoard()

  const commands = useBoardCommands()

  const databaseMutation = useDatabaseMutation()

  const board = active.data

  const settings = useSettings()

  const feedback = useMoveFeedback(
    JSON.stringify([board?.id, board?.moves]),
    settings.status === 'ready' ? settings.data : undefined,
    active.status !== 'ready' || settings.status !== 'ready'
  )

  if (active.status === 'error' || settings.status === 'error') {
    return (
      <SafeAreaView edges={['left', 'right']} style={{ flex: 1 }}>
        <ErrorView
          onRetry={() => {
            active.retry()
            settings.retry()
          }}
        />
      </SafeAreaView>
    )
  }

  if (active.status !== 'ready' || settings.status !== 'ready') {
    return (
      <SafeAreaView edges={['left', 'right']} style={{ flex: 1 }}>
        <LoadingView />
      </SafeAreaView>
    )
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={{
          ...(!board || board.moves.length === 0 ? { flexGrow: 1, justifyContent: 'center' } : {}),
          padding: Dimens.padding.medium,
          width: '100%',
          maxWidth: Dimens.contentWidth,
          alignSelf: 'center',
        }}
      >
        {board ? (
          <MoveHistory
            key={board.id}
            board={board}
            onCursor={(cursor, jump) => {
              const result = databaseMutation.run(() => commands.setCursor(board.id, cursor))

              if (result.ok && result.value) {
                const event = cursorFeedback(board.moves, board.cursor, cursor, jump)

                if (event) {
                  feedback(event)
                }
              }
            }}
          />
        ) : (
          <EmptyView
            illustration='board'
            title='No active board'
            description='Press + to create a board or import a PGN, or open a saved board in Boards.'
          />
        )}
      </ScrollView>
    </SafeAreaView>
  )
}

export default HistoryScreen
