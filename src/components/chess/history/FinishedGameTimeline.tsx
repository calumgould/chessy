import type { NavigationProp } from '@react-navigation/native'
import { useMemo, useState } from 'react'
import { View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-screens/experimental'

import SourceBoard from '@/components/chess/board/SourceBoard'
import Button from '@/components/common/Button'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import usePreparedSourceFrames from '@/hooks/chess/usePreparedSourceFrames'
import useReviewPlayback from '@/hooks/chess/useReviewPlayback'
import useGameReviewPresence from '@/hooks/data/useGameReviewPresence'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { SavedBoardRecord } from '@/types/boards'
import type { OnMoveFeedback } from '@/types/feedback'
import type { AnalysisScreenProps, HomeTabsParamList } from '@/types/navigation'
import { getOppositeOrientation } from '@/utils/chess/board/orientation'
import { getGameResultDescription } from '@/utils/chess/game/gameResultDescription'
import { cursorFeedback } from '@/utils/chess/history/moveFeedback'
import formatLabel from '@/utils/formatLabel'

import GameResultCard from './GameResultCard'
import HistoryControls from './HistoryControls'
import MovePillStrip from './MovePillStrip'

const FinishedGameTimeline = ({
  board,
  navigation,
  onFeedback,
  autoplayIntervalMs,
}: {
  autoplayIntervalMs: number
  onFeedback: OnMoveFeedback
  board: SavedBoardRecord
  navigation: AnalysisScreenProps['navigation']
}) => {
  const { colors } = useAppTheme()

  const review = useGameReviewPresence(board.id)

  const preparation = usePreparedSourceFrames(board.id, board.moves, review.status === 'ready')
  const frames = preparation.frames

  const source = JSON.stringify([board.id, board.moves])

  const playback = useReviewPlayback(
    source,
    board.moves.length,
    review.status !== 'ready' || preparation.status !== 'ready',
    board.cursor,
    step => {
      const event = cursorFeedback(
        board.moves,
        step.from,
        step.to,
        step.jump,
        frames?.[step.to]?.san
      )

      if (event) {
        onFeedback(event)
      }
    },
    autoplayIntervalMs
  )

  const [orientation, setOrientation] = useState(board.orientation)

  const pills = useMemo(
    () => frames?.map((frame, ply) => ({ ply, san: frame.san })) ?? [],
    [frames]
  )

  const status = board.gameStatus

  const reason =
    status.reason && status.reason !== 'declared' ? formatLabel(status.reason) : 'Declared result'

  const frame = frames?.[playback.ply]

  if (review.status === 'error') {
    return <ErrorView onRetry={review.retry} />
  }

  if (preparation.status === 'error') {
    return <ErrorView onRetry={preparation.retry} />
  }

  if (review.status !== 'ready' || preparation.status !== 'ready' || !frame) {
    return (
      <View style={{ alignItems: 'center' }}>
        <LoadingView />

        <Text>Opening game…</Text>
      </View>
    )
  }

  return (
    <SafeAreaView
      edges={{ left: true, right: true }}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        style={{ flex: 1 }}
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={{
          width: '100%',
          maxWidth: Dimens.contentWidth,
          alignSelf: 'center',
          paddingHorizontal: Dimens.padding.small,
          paddingVertical: Dimens.padding.medium,
          gap: Dimens.margin.small,
        }}
      >
        <View style={{ width: '100%', aspectRatio: 1 }}>
          <SourceBoard
            boardId={`finished-${board.id}`}
            frame={frame}
            orientation={orientation}
            animateMoves={playback.animateMoves}
          />
        </View>

        <View
          style={{
            height: 56,
            backgroundColor: colors.surfaceInset,
            borderRadius: Dimens.radius.small,
          }}
        >
          <MovePillStrip moves={pills} cursor={playback.ply} onCursor={playback.select} />
        </View>

        <HistoryControls
          status=''
          cursor={playback.ply}
          lastPly={board.moves.length}
          onCursor={playback.select}
          onStep={playback.step}
          onFlip={() => {
            playback.pause()
            setOrientation(value => getOppositeOrientation(value))
          }}
          canPlaySuggestedMove={false}
          onPlaySuggestedMove={() => {}}
          onTogglePlayback={playback.playing ? playback.pause : playback.toggle}
          playing={playback.playing}
        />

        <GameResultCard
          title={reason}
          result={status.result}
          crowned={status.result !== '1/2-1/2'}
          statusTestID='finished-result-status'
          players={board}
          description={getGameResultDescription(status)}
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
        </GameResultCard>
      </ScrollView>
    </SafeAreaView>
  )
}

export default FinishedGameTimeline
