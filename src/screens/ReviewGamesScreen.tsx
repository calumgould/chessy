import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { LegendList } from '@legendapp/list/react-native'
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { View } from 'react-native'
import { TouchableRipple } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import BoardListSectionHeader from '@/components/boards/BoardListSectionHeader'
import BoardPreviewRow from '@/components/boards/BoardPreviewRow'
import BoardPreview from '@/components/chess/board/BoardPreview'
import EmptyView from '@/components/common/EmptyView'
import ErrorView from '@/components/common/ErrorView'
import IconButton from '@/components/common/IconButton'
import LoadingView from '@/components/common/LoadingView'
import VectorIcon from '@/components/common/VectorIcon'
import ReviewGamePickerModal from '@/components/modals/ReviewGamePickerModal'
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

  const picker = useRef<BottomSheetModal>(null)
  const pickerRequested = useRef(false)
  const pickerPresented = useRef(false)
  const pickerClosing = useRef(false)
  const selected = useRef<string | null>(null)

  const openGame = useCallback(
    (boardId: string) => {
      navigation.navigate('GameReview', { boardId, entryIntent: `${Date.now()}` })
    },
    [navigation]
  )

  const openPicker = useCallback(() => {
    if (!pickerRequested.current) {
      pickerRequested.current = true
      picker.current?.present()
    }
  }, [])

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: () => (
        <IconButton
          disabled={games.status !== 'ready'}
          testID='review-create-open'
          icon={({ size, color }) => <VectorIcon name='plus' size={size} color={color} />}
          iconColor={colors.primary}
          style={{ width: 44, height: 44, margin: 0 }}
          onPress={openPicker}
        />
      ),
    })

    return () => navigation.setOptions({ headerRight: undefined })
  }, [navigation, colors.primary, openPicker, games.status])

  useEffect(
    () =>
      navigation.addListener('blur', () => {
        selected.current = null
        pickerClosing.current = pickerRequested.current

        if (pickerPresented.current) {
          picker.current?.dismiss()
        }
      }),
    [navigation]
  )

  const completed = games.status === 'ready' ? games.data.filter(isGameCompleted) : []

  const eligible = completed.filter(game => !game.hasReview)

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
        <LoadingView />
      ) : (
        <LegendList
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
                  icon={item.reviewed ? 'check-decagram' : 'chess-knight'}
                />
              )
            }

            const game = item.game
            const moveCount = getMoveNumber(game.moveCount)

            return (
              <TouchableRipple
                borderless
                accessibilityRole='button'
                onPress={() => openGame(game.id)}
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: Dimens.radius.medium,
                }}
              >
                <BoardPreviewRow
                  title={game.name}
                  players={game}
                  fen={game.finalFen}
                  gameStatus={game.gameStatus}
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

      <ReviewGamePickerModal
        ref={picker}
        games={eligible}
        loading={games.status !== 'ready'}
        retry={games.status === 'error' ? games.retry : undefined}
        onSelect={boardId => {
          if (!pickerPresented.current || pickerClosing.current || selected.current) {
            return
          }

          selected.current = boardId
          pickerClosing.current = true
          picker.current?.dismiss()
        }}
        onPresentedChange={presented => {
          pickerPresented.current = presented

          if (presented && pickerClosing.current) {
            picker.current?.dismiss()
          }
        }}
        onDismiss={() => {
          const boardId = selected.current

          selected.current = null
          pickerRequested.current = false
          pickerPresented.current = false
          pickerClosing.current = false

          if (boardId && navigation.isFocused() && eligible.some(game => game.id === boardId)) {
            openGame(boardId)
          }
        }}
      />
    </SafeAreaView>
  )
}

export default ReviewGamesScreen
