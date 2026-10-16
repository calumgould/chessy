import { ScrollView } from 'react-native-gesture-handler'
import { Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import { MoveHistory } from '@/components/chess/MoveHistory'
import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { EmptyView } from '@/components/common/EmptyView'
import { useActiveBoard } from '@/hooks/data/useActiveBoard'
import { useBoardCommands } from '@/hooks/data/useBoardCommands'
import { useDatabaseMutation } from '@/hooks/data/useDatabaseMutation'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'

export const HistoryScreen = () => {
  const active = useActiveBoard()
  const commands = useBoardCommands()
  const mutation = useDatabaseMutation()
  const { colors } = useAppTheme()
  const board = active.data

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1 }}>
      <ScrollView
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={{
          padding: Dimens.spacing.medium,
          width: '100%',
          maxWidth: Dimens.layout.contentWidth,
          alignSelf: 'center',
        }}
      >
        {active.status !== 'ready' ? (
          <DatabaseReadStatus
            status={active.status}
            retry={active.retry}
            subject='the active board'
          />
        ) : board ? (
          <MoveHistory
            key={board.id}
            board={board}
            onCursor={cursor => mutation.run(() => commands.setCursor(board.id, cursor))}
          />
        ) : (
          <EmptyView title='No active board' description='Create or open a board in Boards.' />
        )}

        {mutation.error && (
          <Text accessibilityRole='alert' style={{ color: colors.error }}>
            {mutation.error}
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
