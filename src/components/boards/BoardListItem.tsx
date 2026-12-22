import Swipeable from 'react-native-gesture-handler/ReanimatedSwipeable'

import BoardPreview from '@/components/chess/board/BoardPreview'
import { RowAction, VectorIcon } from '@/components/ui'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardSummary } from '@/types/boards'

import BoardPreviewRow from './BoardPreviewRow'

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
        <RowAction
          variant='destructive'
          testID={`delete-board-${index}`}
          onPress={() => {
            swipeable.close()
            onDelete(board)
          }}
        >
          <VectorIcon name='trash-can-outline' color={colors.onError} />
        </RowAction>
      )}
    >
      <RowAction testID={`open-board-${index}`} onPress={() => onOpen(board)}>
        <BoardPreviewRow
          title={board.name}
          fen={board.currentFen}
          gameStatus={board.gameStatus}
          players={board}
          updatedAt={board.updatedAt}
          preview={
            <BoardPreview
              boardId={board.id}
              fen={board.currentFen}
              orientation={board.orientation}
            />
          }
        />
      </RowAction>
    </Swipeable>
  )
}

export default BoardListItem
