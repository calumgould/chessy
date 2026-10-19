import { useMemo } from 'react'
import { View } from 'react-native'
import { Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-screens/experimental'

import GameReviewResults from '@/components/chess/review/GameReviewResults'
import Button from '@/components/common/Button'
import EmptyView from '@/components/common/EmptyView'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import useGameReviewRunner from '@/hooks/chess/useGameReviewRunner'
import useReviewEntry from '@/hooks/chess/useReviewEntry'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useSelectedReviewData from '@/hooks/data/useSelectedReviewData'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { GameReviewScreenProps } from '@/types/navigation'
import { deriveValidatedMoveReviews } from '@/utils/chess/review/moveReview'
import { buildSourceFrames, prepareReview } from '@/utils/chess/review/reviewPresentation'

const GameReviewScreen = ({ route }: GameReviewScreenProps) => {
  const { boardId, entryIntent } = route.params

  const { colors } = useAppTheme()

  const resource = useSelectedReviewData(boardId)

  const commands = useBoardCommands()

  const board = resource.data?.board ?? null

  const runner = useGameReviewRunner(
    board,
    resource.data?.settings.analysisProfile ?? 'quick',
    commands.saveGameReview,
    { eligible: resource.status === 'ready', hasCompletedReview: Boolean(resource.data?.review) }
  )

  const { snapshot } = runner

  const evidence = snapshot.unsavedReview ?? resource.data?.review ?? null

  const sourceFrames = useMemo(() => buildSourceFrames(board?.moves ?? []), [board?.moves])

  const presentation = useMemo(() => {
    try {
      return {
        model: evidence
          ? prepareReview(evidence, deriveValidatedMoveReviews(evidence), sourceFrames)
          : null,
        failed: false,
      }
    } catch {
      return { model: null, failed: true }
    }
  }, [evidence, sourceFrames])

  const entry = useReviewEntry({
    intentKey: `${route.key}:${entryIntent ?? route.key}`,
    ready: resource.status === 'ready',
    failed: resource.status === 'error' || presentation.failed,
    hasReview: Boolean(resource.data?.review),
    canStart: runner.canStart,
    started: snapshot.status === 'running',
    start: runner.start,
  })

  if (resource.status === 'error') {
    return <ErrorView onRetry={resource.retry} />
  }

  if (resource.status !== 'ready') {
    return <LoadingView />
  }

  const showingProgress =
    !presentation.failed &&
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
    if (snapshot.unsavedReview) {
      return (
        <View style={{ backgroundColor: colors.errorContainer, padding: Dimens.padding.small }}>
          <Text style={{ color: colors.onErrorContainer }}>Not saved. Retry before leaving.</Text>

          <Button disabled={!runner.canRetrySave} onPress={runner.retrySave}>
            Retry saving
          </Button>
        </View>
      )
    }

    if (presentation.failed) {
      return (
        <ErrorView
          title='Could not open the review.'
          onRetry={resource.retry}
          retryLabel='Reload review'
        />
      )
    }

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
          sourceFrames={sourceFrames}
          prepared={presentation.model}
          progress={progress}
          notice={renderNotice()}
        />
      )}
    </SafeAreaView>
  )
}

export default GameReviewScreen
