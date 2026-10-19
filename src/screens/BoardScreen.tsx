import { ScrollView } from 'react-native-gesture-handler'
import { SafeAreaView } from 'react-native-safe-area-context'

import BoardContent from '@/components/chess/board/BoardContent'
import FinishedGameTimeline from '@/components/chess/history/FinishedGameTimeline'
import EmptyView from '@/components/common/EmptyView'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import useMoveFeedback from '@/hooks/chess/useMoveFeedback'
import useActiveBoard from '@/hooks/data/useActiveBoard'
import useSettings from '@/hooks/data/useSettings'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { AnalysisScreenProps } from '@/types/navigation'
import { isGameCompleted } from '@/utils/chess/board/status'

const BoardScreen = ({ navigation }: AnalysisScreenProps) => {
  const { colors } = useAppTheme()

  const active = useActiveBoard()

  const settings = useSettings()

  const feedback = useMoveFeedback(
    active.data?.id ?? '',
    settings.status === 'ready' ? settings.data : undefined,
    active.status !== 'ready' || !active.data
  )

  if (active.status === 'error' || settings.status === 'error') {
    return (
      <SafeAreaView
        edges={['left', 'right']}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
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
      <SafeAreaView
        edges={['left', 'right']}
        style={{ flex: 1, backgroundColor: colors.background }}
      >
        <LoadingView />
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
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          contentInsetAdjustmentBehavior='automatic'
          contentContainerStyle={{
            flexGrow: 1,
            padding: Dimens.padding.large,
            gap: Dimens.margin.medium,
          }}
        >
          <EmptyView
            illustration='board'
            title='No active board'
            description='Press + to create a board or import a PGN, or open a saved board in Boards.'
          />
        </ScrollView>
      </SafeAreaView>
    )
  }

  if (isGameCompleted(active.data)) {
    return (
      <FinishedGameTimeline
        key={active.data.id}
        navigation={navigation}
        board={active.data}
        autoplayIntervalMs={settings.data.autoplayIntervalMs}
        onFeedback={feedback}
      />
    )
  }

  return (
    <BoardContent
      key={active.data.id}
      navigation={navigation}
      board={active.data}
      settings={settings.data}
      onFeedback={feedback}
    />
  )
}

export default BoardScreen
