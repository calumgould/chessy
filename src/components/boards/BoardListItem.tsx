import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable'
import { TouchableRipple } from 'react-native-paper'

import BoardPreviewRow from '@/components/boards/BoardPreviewRow'
import BoardPreview from '@/components/chess/board/BoardPreview'
import VectorIcon from '@/components/common/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardSummary } from '@/types/boards'

type Props = {
  board: BoardSummary
  index: number
  onOpen: (board: BoardSummary) => void
  onDelete: (board: BoardSummary) => void
}

const BoardListItem = ({ board, index, onOpen, onDelete }: Props) => {
  const { colors } = useAppTheme()

  return (
    <Swipeable
      containerStyle={{ borderRadius: Dimens.radius.medium, overflow: 'hidden' }}
      overshootRight={false}
      renderRightActions={(_progress, _translation, swipeable) => (
        <TouchableRipple
          testID={`delete-board-${index}`}
          accessibilityRole='button'
          accessibilityLabel={`Delete ${board.name}`}
          onPress={() => {
            swipeable.close()
            onDelete(board)
          }}
          style={{
            justifyContent: 'center',
            alignItems: 'center',
            paddingHorizontal: Dimens.padding.large,
            backgroundColor: colors.error,
            minWidth: 48,
          }}
        >
          <VectorIcon name='trash-can-outline' color={colors.onError} />
        </TouchableRipple>
      )}
    >
      <TouchableRipple
        testID={`open-board-${index}`}
        accessibilityRole='button'
        onPress={() => onOpen(board)}
        borderless
        style={{ borderRadius: Dimens.radius.medium }}
      >
        <BoardPreviewRow
          title={board.name}
          players={board}
          fen={board.currentFen}
          gameStatus={board.gameStatus}
          preview={
            <BoardPreview
              boardId={board.id}
              fen={board.currentFen}
              orientation={board.orientation}
            />
          }
        />
      </TouchableRipple>
    </Swipeable>
  )
}

export default BoardListItem
