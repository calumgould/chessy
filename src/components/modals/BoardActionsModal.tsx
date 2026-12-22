import type { BottomSheetModal as GorhomBottomSheetModal } from '@gorhom/bottom-sheet'
import { forwardRef } from 'react'
import { View } from 'react-native'

import { ActionListItem, BottomSheetModal, ErrorView, LoadingView, Text } from '@/components/ui'
import type useActiveBoard from '@/hooks/data/useActiveBoard'
import type { BoardOrientation } from '@/types/boards'

const BoardActionsModal = forwardRef<
  GorhomBottomSheetModal,
  {
    board: ReturnType<typeof useActiveBoard>
    onRename: () => void
    onResign: (side: BoardOrientation) => void
    onDismiss: () => void
    onPresentedChange: (presented: boolean) => void
  }
>(({ board, onRename, onResign, onDismiss, onPresentedChange }, ref) => {
  const saved = board.status === 'ready' ? board.data : null
  const atEnd = saved && saved.cursor === saved.moves.length

  return (
    <BottomSheetModal
      ref={ref}
      baseProps={{ title: 'Board actions', onDismiss, onPresentedChange }}
    >
      {board.status === 'error' ? (
        <ErrorView onRetry={board.retry} />
      ) : board.status !== 'ready' ? (
        <LoadingView />
      ) : !saved ? (
        <Text>No board selected.</Text>
      ) : (
        <View>
          <ActionListItem
            testID='rename-board'
            label='Edit board details'
            onPress={onRename}
            leftItem={{ type: 'icon', icon: 'pencil-outline' }}
            showDivider={!saved.gameStatus.finished}
          />

          {!saved.gameStatus.finished ? (
            <>
              <ActionListItem
                label='White resigns'
                disabled={!atEnd}
                onPress={() => onResign('white')}
                leftItem={{ type: 'icon', icon: 'chess-king' }}
                showDivider
              />

              <ActionListItem
                label='Black resigns'
                disabled={!atEnd}
                onPress={() => onResign('black')}
                leftItem={{ type: 'icon', icon: 'chess-king' }}
              />

              {!atEnd ? (
                <Text variant='bodySmall' tone='muted'>
                  Go to the last saved move to resign. All saved moves will be kept.
                </Text>
              ) : null}
            </>
          ) : null}
        </View>
      )}
    </BottomSheetModal>
  )
})

BoardActionsModal.displayName = 'BoardActionsModal'

export default BoardActionsModal
