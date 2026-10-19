import { Chessboard } from '@vibechess/chessboard-native'
import { memo } from 'react'
import { View } from 'react-native'

import { stauntyPieceRenderers } from '@/components/chess/board/StauntyPieces'
import useAppTheme from '@/hooks/theme/useAppTheme'
import type { BoardOrientation } from '@/types/boards'

type Props = {
  boardId: string
  fen: string
  orientation: BoardOrientation
}

const Preview = ({ boardId, fen, orientation }: Props) => {
  const { colors } = useAppTheme()

  return (
    <View pointerEvents='none' style={{ width: '100%', aspectRatio: 1 }}>
      <Chessboard
        boardId={`preview-${boardId}`}
        position={fen}
        pieceRenderers={stauntyPieceRenderers}
        orientation={orientation}
        showNotation={false}
        interactionPermissions={{ drag: false }}
        theme={{
          lightSquare: { backgroundColor: colors.boardLight },
          darkSquare: { backgroundColor: colors.boardDark },
        }}
      />
    </View>
  )
}

const BoardPreview = memo(Preview)

export default BoardPreview
