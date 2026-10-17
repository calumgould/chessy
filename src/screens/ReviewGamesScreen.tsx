import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'
import { View } from 'react-native'
import { FlatList, RectButton } from 'react-native-gesture-handler'
import { IconButton, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import { BoardPreviewRow } from '@/components/boards/BoardPreviewRow'
import { BoardPreview } from '@/components/chess/BoardPreview'
import { ActionListItem } from '@/components/common/ActionListItem'
import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { EmptyView } from '@/components/common/EmptyView'
import { SheetModal } from '@/components/common/SheetModal'
import { VectorIcon } from '@/components/common/VectorIcon'
import { useReviewGames } from '@/hooks/data/useReviewGames'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { ReviewGameSummary } from '@/types/games'
import type { ReviewGamesScreenProps } from '@/types/navigation'

type ReviewRow =
  | { key: string; type: 'section'; title: string; count: number; reviewed: boolean }
  | { key: string; type: 'game'; game: ReviewGameSummary }

export const ReviewGamesScreen = ({ navigation }: ReviewGamesScreenProps) => {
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
          testID='review-create-open'
          icon={({ size, color }) => <VectorIcon name='plus' size={size} color={color} />}
          iconColor={colors.primary}
          style={{ width: 44, height: 44, margin: 0 }}
          onPress={openPicker}
        />
      ),
    })

    return () => navigation.setOptions({ headerRight: undefined })
  }, [navigation, colors.primary, openPicker])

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

  const completed =
    games.status === 'ready' ? games.data.filter(game => game.gameStatus.finished) : []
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
      {games.status !== 'ready' ? (
        <DatabaseReadStatus status={games.status} retry={games.retry} subject='your games' />
      ) : (
        <FlatList
          data={rows}
          keyExtractor={row => row.key}
          contentInsetAdjustmentBehavior='automatic'
          style={{
            flex: 1,
            width: '100%',
            maxWidth: Dimens.layout.contentWidth,
            alignSelf: 'center',
          }}
          contentContainerStyle={{ padding: Dimens.spacing.medium }}
          ItemSeparatorComponent={() => <View style={{ height: Dimens.spacing.small }} />}
          ListEmptyComponent={
            <EmptyView
              title='No completed games'
              description='Finish a game or import one with a result.'
            />
          }
          renderItem={({ item }) => {
            if (item.type === 'section') {
              return (
                <View
                  testID={item.reviewed ? 'review-section-reviewed' : 'review-section-pending'}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: Dimens.spacing.small,
                    paddingVertical: Dimens.spacing.small,
                  }}
                >
                  <VectorIcon
                    name={item.reviewed ? 'check-decagram' : 'chess-knight'}
                    color={colors.primary}
                  />

                  <Text variant='titleMedium' style={{ flex: 1 }}>
                    {item.title}
                  </Text>

                  <Text variant='labelLarge' style={{ color: colors.onSurfaceVariant }}>
                    {item.count}
                  </Text>
                </View>
              )
            }

            const game = item.game
            const moveCount = Math.ceil(game.moveCount / 2)
            const outcome =
              game.gameStatus.result === '1/2-1/2'
                ? 'Draw'
                : game.gameStatus.result === '1-0'
                  ? 'White wins'
                  : 'Black wins'

            return (
              <RectButton
                onPress={() => openGame(game.id)}
                style={{
                  backgroundColor: colors.surface,
                  borderRadius: Dimens.layout.cornerRadius / 2,
                }}
              >
                <BoardPreviewRow
                  style={{ paddingHorizontal: Dimens.spacing.medium }}
                  previewStyle={{ width: '32%', maxWidth: 128 }}
                  contentStyle={{ gap: Dimens.spacing.small / 2 }}
                  preview={
                    <BoardPreview
                      boardId={`review-list-${game.id}`}
                      fen={game.finalFen}
                      orientation={game.orientation}
                    />
                  }
                >
                  <Text variant='titleMedium'>{game.name}</Text>

                  <Text variant='bodyMedium'>{`${outcome} · ${game.gameStatus.result}`}</Text>

                  <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
                    {`${moveCount} ${moveCount === 1 ? 'move' : 'moves'}`}
                  </Text>
                </BoardPreviewRow>
              </RectButton>
            )
          }}
        />
      )}

      <SheetModal
        ref={picker}
        scroll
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
      >
        <Text variant='titleLarge'>Review a game</Text>

        {games.status !== 'ready' ? (
          <DatabaseReadStatus status={games.status} retry={games.retry} subject='your games' />
        ) : eligible.length === 0 ? (
          <Text>No completed games to review.</Text>
        ) : (
          eligible.map((game, index) => (
            <ActionListItem
              key={game.id}
              label={game.name}
              showDivider={index < eligible.length - 1}
              rightItem={{
                type: 'action',
                icon: 'chess-knight',
                onPress: () => {
                  if (!pickerPresented.current || pickerClosing.current || selected.current) {
                    return
                  }

                  selected.current = game.id
                  pickerClosing.current = true
                  picker.current?.dismiss()
                },
              }}
            />
          ))
        )}
      </SheetModal>
    </SafeAreaView>
  )
}
