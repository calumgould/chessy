import type { NavigationProp } from '@react-navigation/native'
import { useMemo, useState } from 'react'
import { useWindowDimensions, View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { Button } from 'react-native-paper'
import { SafeAreaView } from 'react-native-screens/experimental'

import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { useReviewPlayback } from '@/hooks/chess/useReviewPlayback'
import { useGameReviewPresence } from '@/hooks/data/useGameReviewPresence'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { SavedBoardRecord } from '@/types/boards'
import type { AnalysisScreenProps, HomeTabsParamList } from '@/types/navigation'
import { buildSourceFrames } from '@/utils/chess/reviewPresentation'

import { GameResultCard } from './GameResultCard'
import { HistoryControls } from './HistoryControls'
import { MovePillStrip } from './MovePillStrip'
import { SourceBoard } from './SourceBoard'

export const FinishedGameTimeline = ({
  board,
  navigation,
}: {
  board: SavedBoardRecord
  navigation: AnalysisScreenProps['navigation']
}) => {
  const { colors } = useAppTheme()
  const review = useGameReviewPresence(board.id)
  const { width, height } = useWindowDimensions()
  const [viewportHeight, setViewportHeight] = useState(0)
  const wide = width > height
  const frames = useMemo(() => buildSourceFrames(board.moves), [board.moves])
  const source = JSON.stringify([board.id, board.moves])
  const playback = useReviewPlayback(source, board.moves.length, false, board.cursor)
  const [orientation, setOrientation] = useState(board.orientation)
  const pills = useMemo(() => frames.map((frame, ply) => ({ ply, san: frame.san })), [frames])
  const status = board.gameStatus
  const result =
    status.result === '1/2-1/2' ? 'Draw' : status.result === '1-0' ? 'White wins' : 'Black wins'
  const reason =
    status.reason === 'checkmate'
      ? 'Checkmate'
      : status.reason === 'stalemate'
        ? 'Stalemate'
        : status.reason === 'insufficient-material'
          ? 'Insufficient material'
          : 'Declared result'
  const frame = frames[playback.ply]
  const resultArea = (
    <GameResultCard
      title={reason}
      winner={result}
      crowned={status.result !== '1/2-1/2'}
      compact={wide}
      statusTestID='finished-result-status'
      description={
        status.reason === 'checkmate'
          ? 'The king is in check with no legal escape.'
          : status.reason === 'stalemate'
            ? 'The side to move is not in check, but has no legal moves.'
            : status.reason === 'insufficient-material'
              ? 'Neither side has enough material to checkmate.'
              : `Saved result: ${status.result}.`
      }
    >
      <Button
        testID='finished-review'
        mode='contained'
        disabled={review.status !== 'ready'}
        onPress={() => {
          playback.pause()
          navigation.getParent<NavigationProp<HomeTabsParamList>>()?.navigate('Review', {
            screen: 'GameReview',
            params: { boardId: board.id, entryIntent: `${Date.now()}` },
            initial: false,
          })
        }}
      >
        {review.status === 'ready' && review.data ? 'View review' : 'Review'}
      </Button>

      {review.status !== 'ready' ? (
        <DatabaseReadStatus status={review.status} retry={review.retry} subject='this review' />
      ) : null}
    </GameResultCard>
  )
  const controls = (
    <>
      <View
        style={{
          height: 56,
          backgroundColor: colors.surfaceInset,
          borderRadius: Dimens.layout.cornerRadius / 2,
        }}
      >
        <MovePillStrip moves={pills} cursor={playback.ply} onCursor={playback.select} />
      </View>

      <HistoryControls
        status=''
        cursor={playback.ply}
        length={board.moves.length}
        onCursor={playback.select}
        onFlip={() => {
          playback.pause()
          setOrientation(value => (value === 'white' ? 'black' : 'white'))
        }}
        canPlaySuggestedMove={false}
        onPlaySuggestedMove={() => {}}
        onTogglePlayback={playback.toggle}
        playing={playback.playing}
      />
    </>
  )
  const boardView = (
    <SourceBoard boardId={`finished-${board.id}`} frame={frame} orientation={orientation} />
  )

  return (
    <SafeAreaView
      edges={{ left: true, right: true, bottom: true }}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior='automatic'
        onLayout={event => setViewportHeight(event.nativeEvent.layout.height)}
        contentContainerStyle={{
          width: '100%',
          maxWidth: wide ? Dimens.layout.detailWidth : Dimens.layout.contentWidth,
          alignSelf: 'center',
          paddingHorizontal: Dimens.spacing.small,
          paddingVertical: Dimens.spacing.medium,
          gap: Dimens.spacing.small,
        }}
      >
        {wide ? (
          <View
            style={{
              height: Math.max(0, viewportHeight - Dimens.spacing.medium * 2),
              flexDirection: 'row',
              gap: Dimens.spacing.medium,
            }}
          >
            {boardView}

            <View style={{ flex: 1, justifyContent: 'center' }}>{controls}</View>
          </View>
        ) : (
          <>
            <View style={{ width: '100%', aspectRatio: 1 }}>{boardView}</View>

            {controls}
          </>
        )}

        {resultArea}
      </ScrollView>
    </SafeAreaView>
  )
}
