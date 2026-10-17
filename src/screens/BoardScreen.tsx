import { ScrollView } from 'react-native-gesture-handler'
import { SafeAreaView } from 'react-native-safe-area-context'

import { BoardContent } from '@/components/chess/BoardContent'
import { FinishedGameTimeline } from '@/components/chess/FinishedGameTimeline'
import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { EmptyView } from '@/components/common/EmptyView'
import { useActiveBoard } from '@/hooks/data/useActiveBoard'
import { useSettings } from '@/hooks/data/useSettings'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { AnalysisScreenProps } from '@/types/navigation'

export const BoardScreen = ({ navigation }: AnalysisScreenProps) => {
  const { colors } = useAppTheme()
  const active = useActiveBoard()
  const settings = useSettings()

  if (active.status !== 'ready' || settings.status !== 'ready') {
    return (
      <SafeAreaView
        edges={['left', 'right']}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <DatabaseReadStatus
          status={active.status === 'error' || settings.status === 'error' ? 'error' : 'loading'}
          retry={() => {
            active.retry()
            settings.retry()
          }}
          subject='your board and settings'
        />
      </SafeAreaView>
    )
  }

  if (!active.data) {
    return (
      <SafeAreaView
        edges={['left', 'right']}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <ScrollView
          contentInsetAdjustmentBehavior='automatic'
          contentContainerStyle={{
            flexGrow: 1,
            padding: Dimens.spacing.large,
            gap: Dimens.spacing.medium,
          }}
        >
          <EmptyView title='No active board' description='Create or open a board in Boards.' />
        </ScrollView>
      </SafeAreaView>
    )
  }

  if (active.data.gameStatus.finished) {
    return <FinishedGameTimeline key={active.data.id} navigation={navigation} board={active.data} />
  }

  return (
    <BoardContent
      key={active.data.id}
      navigation={navigation}
      board={active.data}
      settings={settings.data}
    />
  )
}
