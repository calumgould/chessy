import { View } from 'react-native'
import { RectButton } from 'react-native-gesture-handler'
import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable'
import { Text } from 'react-native-paper'

import { BoardPreview } from '@/components/chess/BoardPreview'
import { VectorIcon } from '@/components/common/VectorIcon'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { BoardSummary } from '@/types/boards'
import { getBoardSummaryStatus } from '@/utils/chess/status'

type Props = {
  board: BoardSummary
  index: number
  onOpen: (board: BoardSummary) => void
  onDelete: (board: BoardSummary) => void
}

export const BoardListItem = ({ board, index, onOpen, onDelete }: Props) => {
  const { colors } = useAppTheme()
  const status = getBoardSummaryStatus(board.currentFen)

  return (
    <Swipeable
      overshootRight={false}
      renderRightActions={(_progress, _translation, swipeable) => (
        <RectButton
          testID={`delete-board-${index}`}
          onPress={() => {
            swipeable.close()
            onDelete(board)
          }}
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: Dimens.spacing.large,
            backgroundColor: colors.error,
            minWidth: 48,
          }}
        >
          <View accessible accessibilityRole='button' accessibilityLabel={`Delete ${board.name}`}>
            <VectorIcon name='trash-can-outline' color={colors.onError} />
          </View>
        </RectButton>
      )}
    >
      <RectButton
        testID={`open-board-${index}`}
        onPress={() => onOpen(board)}
        style={{ backgroundColor: colors.background }}
      >
        <View
          accessible
          accessibilityRole='button'
          accessibilityLabel={`${board.name}, ${status}${board.lastMoveSan ? `, ${board.lastMoveSan}` : ''}`}
          accessibilityHint='Opens this board. Swipe left to reveal Delete.'
          accessibilityActions={[{ name: 'delete', label: 'Delete' }]}
          onAccessibilityAction={event => {
            if (event.nativeEvent.actionName === 'delete') {
              onDelete(board)
            }
          }}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: Dimens.spacing.medium,
            paddingVertical: Dimens.spacing.medium,
          }}
        >
          <View
            style={{
              width: '38%',
              maxWidth: 168,
              borderRadius: Dimens.layout.cornerRadius / 2,
              overflow: 'hidden',
            }}
          >
            <BoardPreview
              boardId={board.id}
              fen={board.currentFen}
              orientation={board.orientation}
            />
          </View>

          <View style={{ flex: 1, minWidth: 0, gap: Dimens.spacing.small }}>
            <Text variant='titleMedium' style={{ color: colors.onSurface, fontWeight: '500' }}>
              {board.name}
            </Text>

            <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
              {`${status}${board.lastMoveSan ? ` · ${board.lastMoveSan}` : ''}`}
            </Text>
          </View>
        </View>
      </RectButton>
    </Swipeable>
  )
}
