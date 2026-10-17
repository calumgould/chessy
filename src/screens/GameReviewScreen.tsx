import { useMemo } from 'react'
import { View } from 'react-native'
import { Button, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-screens/experimental'

import { GameReviewResults } from '@/components/chess/GameReviewResults'
import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { EmptyView } from '@/components/common/EmptyView'
import { useGameReviewRunner } from '@/hooks/chess/useGameReviewRunner'
import { useReviewEntry } from '@/hooks/chess/useReviewEntry'
import { useBoardCommands } from '@/hooks/data/useBoardCommands'
import { useSelectedReviewData } from '@/hooks/data/useSelectedReviewData'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { GameReviewScreenProps } from '@/types/navigation'
import { deriveValidatedMoveReviews } from '@/utils/chess/moveReview'
import { buildSourceFrames, prepareReview } from '@/utils/chess/reviewPresentation'

export const GameReviewScreen = ({ route }: GameReviewScreenProps) => {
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
  const showingProgress =
    !presentation.failed &&
    (resource.status === 'loading' ||
      snapshot.status === 'running' ||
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
  const notice = snapshot.unsavedReview ? (
    <View style={{ backgroundColor: colors.errorContainer, padding: Dimens.spacing.small }}>
      <Text style={{ color: colors.onErrorContainer }}>Not saved. Retry before leaving.</Text>

      <Button disabled={!runner.canRetrySave} onPress={runner.retrySave}>
        Retry saving
      </Button>
    </View>
  ) : presentation.failed ? (
    <View>
      <Text>Could not open the review.</Text>

      <Button onPress={resource.retry}>Reload review</Button>
    </View>
  ) : !presentation.model && !showingProgress ? (
    <View>
      <Text>
        {!board?.moves.length
          ? 'No moves to review.'
          : snapshot.status === 'error'
            ? 'Could not complete the review.'
            : snapshot.status === 'cancelled'
              ? 'Review stopped.'
              : ''}
      </Text>

      <Button mode='contained' disabled={!runner.canStart} onPress={runner.start}>
        Review
      </Button>
    </View>
  ) : null

  return (
    <SafeAreaView
      edges={{ left: true, right: true, bottom: true }}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      {resource.status === 'error' ? (
        <DatabaseReadStatus status='error' retry={resource.retry} subject='this game and review' />
      ) : resource.status === 'ready' && !board ? (
        <EmptyView title='Game unavailable' description='It may have been deleted.' />
      ) : (
        <GameReviewResults
          boardId={boardId}
          board={board}
          sourceFrames={sourceFrames}
          prepared={presentation.model}
          progress={progress}
          notice={notice}
        />
      )}
    </SafeAreaView>
  )
}
