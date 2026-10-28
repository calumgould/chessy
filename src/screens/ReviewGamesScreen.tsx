import { LegendList } from '@legendapp/list/react-native'
import { useCallback } from 'react'
import { View } from 'react-native'
import { TouchableRipple } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import BoardListSectionHeader from '@/components/boards/BoardListSectionHeader'
import BoardPreviewRow from '@/components/boards/BoardPreviewRow'
import BoardPreview from '@/components/chess/board/BoardPreview'
import EmptyView from '@/components/common/EmptyView'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import useReviewGames from '@/hooks/data/useReviewGames'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { ReviewGameSummary } from '@/types/games'
import type { ReviewGamesScreenProps } from '@/types/navigation'
import { isGameCompleted } from '@/utils/chess/board/status'
import { getMoveNumber } from '@/utils/chess/history/formatMoveLabel'

type ReviewRow =
  | { key: string; type: 'section'; title: string; count: number; reviewed: boolean }
  | { key: string; type: 'game'; game: ReviewGameSummary }

const ReviewGamesScreen = ({ navigation }: ReviewGamesScreenProps) => {
  const { colors } = useAppTheme()

  const games = useReviewGames()

  const openGame = useCallback(
    (boardId: string) => {
      navigation.navigate('GameReview', { boardId, entryIntent: `${Date.now()}` })
    },
    [navigation]
  )

  const completed = games.status === 'ready' ? games.data.filter(isGameCompleted) : []

  const rows: ReviewRow[] = [false, true].flatMap(reviewed => {
    const group = completed.filter(game => game.hasReview === reviewed)

    return group.length
      ? [
          {
            key: `section-${reviewed}`,
            type: 'section' as const,
            title: reviewed ? 'Reviewed' : 'To review',
            count: group.length,
            reviewed,
          },
          ...group.map(game => ({ key: game.id, type: 'game' as const, game })),
        ]
      : []
  })

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      {games.status === 'error' ? (
        <ErrorView onRetry={games.retry} />
      ) : games.status !== 'ready' ? (
        <View style={{ flex: 1, justifyContent: 'center' }}>
          <LoadingView
            illustration='loading-boards'
            title='Loading games…'
            description='Reading your saved games and review status.'
          />
        </View>
      ) : (
        <LegendList
          showsVerticalScrollIndicator={false}
          showsHorizontalScrollIndicator={false}
          data={rows}
          keyExtractor={row => row.key}
          getItemType={row => row.type}
          recycleItems={false}
          contentInsetAdjustmentBehavior='automatic'
          style={{
            flex: 1,
            width: '100%',
            maxWidth: Dimens.contentWidth,
            alignSelf: 'center',
          }}
          contentContainerStyle={{ padding: Dimens.padding.medium }}
          ItemSeparatorComponent={() => <View style={{ height: Dimens.margin.small }} />}
          ListEmptyComponent={
            <EmptyView
              illustration='review'
              title='No completed games'
              description='Finish a game or import one with a result.'
            />
          }
          renderItem={({ item }) => {
            if (item.type === 'section') {
              return (
                <BoardListSectionHeader
                  testID={item.reviewed ? 'review-section-reviewed' : 'review-section-pending'}
                  title={item.title}
                  count={item.count}
                  icon={item.reviewed ? 'check-decagram' : 'magnify'}
                />
              )
            }

            const game = item.game
            const moveCount = getMoveNumber(game.moveCount)

            return (
              <TouchableRipple
                borderless
                onPress={() => openGame(game.id)}
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: Dimens.radius.medium,
                }}
              >
                <BoardPreviewRow
                  title={game.name}
                  fen={game.finalFen}
                  gameStatus={game.gameStatus}
                  updatedAt={game.updatedAt}
                  moveDetail={`${moveCount} ${moveCount === 1 ? 'move' : 'moves'}`}
                  preview={
                    <BoardPreview
                      boardId={`review-list-${game.id}`}
                      fen={game.finalFen}
                      orientation={game.orientation}
                    />
                  }
                />
              </TouchableRipple>
            )
          }}
        />
      )}
    </SafeAreaView>
  )
}

export default ReviewGamesScreen
