import { View } from 'react-native'
import { Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-screens/experimental'

import GameReviewResults from '@/components/chess/review/GameReviewResults'
import Button from '@/components/common/Button'
import EmptyView from '@/components/common/EmptyView'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import useGameReviewRunner from '@/hooks/chess/useGameReviewRunner'
import usePreparedReview from '@/hooks/chess/usePreparedReview'
import usePreparedSourceFrames from '@/hooks/chess/usePreparedSourceFrames'
import useReviewEntry from '@/hooks/chess/useReviewEntry'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useSelectedReviewData from '@/hooks/data/useSelectedReviewData'
import useAppTheme from '@/hooks/theme/useAppTheme'
import type { GameReviewScreenProps } from '@/types/navigation'

const GameReviewScreen = ({ route }: GameReviewScreenProps) => {
  const { boardId, entryIntent } = route.params

  const { colors } = useAppTheme()

  const resource = useSelectedReviewData(boardId)

  const commands = useBoardCommands()

  const board = resource.data?.board ?? null

  const source = usePreparedSourceFrames(boardId, board?.moves ?? [], resource.status === 'ready')

  const runner = useGameReviewRunner(
    board,
    resource.data?.settings.analysisProfile ?? 'quick',
    commands.saveGameReview,
    {
      eligible: resource.status === 'ready' && source.status === 'ready',
      hasCompletedReview: Boolean(resource.data?.review),
    }
  )

  const { snapshot } = runner

  const evidence = snapshot.unsavedReview ?? resource.data?.review ?? null

  const presentation = usePreparedReview(evidence, source.frames)
  const preparationFailed = source.status === 'error' || presentation.failed

  const entry = useReviewEntry({
    intentKey: `${route.key}:${entryIntent ?? route.key}`,
    ready: resource.status === 'ready' && source.status === 'ready',
    failed: resource.status === 'error' || preparationFailed,
    hasReview: Boolean(resource.data?.review),
    canStart: runner.canStart,
    started: snapshot.status === 'running',
    start: runner.start,
  })

  if (resource.status === 'error') {
    return <ErrorView onRetry={resource.retry} />
  }

  if (
    resource.status !== 'ready' ||
    (!preparationFailed && (source.status !== 'ready' || (evidence && !presentation.model)))
  ) {
    return (
      <SafeAreaView
        edges={{ left: true, right: true, bottom: true }}
        style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.background }}
      >
        <LoadingView
          illustration='loading-review'
          title='Loading game review…'
          description='Reading the game and any saved analysis.'
        />
      </SafeAreaView>
    )
  }

  if (preparationFailed) {
    return (
      <ErrorView
        title='Could not open the review.'
        onRetry={() => {
          source.retry()
          resource.retry()
        }}
        retryLabel='Reload review'
      />
    )
  }

  const showingProgress =
    !preparationFailed &&
    (snapshot.status === 'running' ||
      (snapshot.status === 'saved' && !presentation.model) ||
      (snapshot.status === 'idle' &&
        !presentation.model &&
        entry.pending &&
        Boolean(board?.moves.length)))

  const progress = showingProgress
    ? {
        ratio: snapshot.progress
          ? snapshot.progress.completedPositions / snapshot.progress.totalPositions
          : 0,
        ply: snapshot.progress?.ply ?? 0,
        cancel: snapshot.status === 'running' ? runner.cancel : undefined,
      }
    : null

  const message = !board?.moves.length
    ? 'No moves to review.'
    : snapshot.status === 'cancelled'
      ? 'Review stopped.'
      : ''

  const renderNotice = () => {
    if (presentation.model || showingProgress) {
      return null
    }

    if (board?.moves.length && snapshot.status === 'error') {
      return (
        <ErrorView
          title='Could not complete the review.'
          onRetry={runner.start}
          retryLabel='Review'
          retryButtonProps={{ mode: 'contained', disabled: !runner.canStart }}
        />
      )
    }

    return (
      <View>
        <Text>{message}</Text>

        <Button mode='contained' disabled={!runner.canStart} onPress={runner.start}>
          Review
        </Button>
      </View>
    )
  }

  return (
    <SafeAreaView
      edges={{ left: true, right: true, bottom: true }}
      style={{
        flex: 1,
        backgroundColor: colors.background,
      }}
    >
      {!board ? (
        <EmptyView
          illustration='question'
          title='Game unavailable'
          description='It may have been deleted.'
        />
      ) : (
        <GameReviewResults
          settings={resource.data.settings}
          boardId={boardId}
          board={board}
          sourceFrames={source.frames ?? []}
          prepared={presentation.model}
          progress={progress}
          notice={renderNotice()}
          saveFailure={
            snapshot.unsavedReview
              ? { onRetry: runner.retrySave, enabled: runner.canRetrySave }
              : undefined
          }
        />
      )}
    </SafeAreaView>
  )
}

export default GameReviewScreen
