import type { PieceRenderer, PieceRenderers } from '@vibechess/chessboard-native'
import { Image, type ImageSourcePropType, View } from 'react-native'

const createStauntyPiece = (source: ImageSourcePropType): PieceRenderer => {
  const StauntyPiece: PieceRenderer = ({ size }) => (
    <View
      accessibilityElementsHidden
      accessible={false}
      importantForAccessibility='no-hide-descendants'
      pointerEvents='none'
      style={{ width: size, height: size }}
    >
      <Image
        accessible={false}
        source={source}
        resizeMode='contain'
        style={{ width: size, height: size }}
      />
    </View>
  )

  return StauntyPiece
}

export const stauntyPieceRenderers = {
  wK: createStauntyPiece(require('../../../assets/pieces/staunty/wK.png')),
  wQ: createStauntyPiece(require('../../../assets/pieces/staunty/wQ.png')),
  wR: createStauntyPiece(require('../../../assets/pieces/staunty/wR.png')),
  wB: createStauntyPiece(require('../../../assets/pieces/staunty/wB.png')),
  wN: createStauntyPiece(require('../../../assets/pieces/staunty/wN.png')),
  wP: createStauntyPiece(require('../../../assets/pieces/staunty/wP.png')),
  bK: createStauntyPiece(require('../../../assets/pieces/staunty/bK.png')),
  bQ: createStauntyPiece(require('../../../assets/pieces/staunty/bQ.png')),
  bR: createStauntyPiece(require('../../../assets/pieces/staunty/bR.png')),
  bB: createStauntyPiece(require('../../../assets/pieces/staunty/bB.png')),
  bN: createStauntyPiece(require('../../../assets/pieces/staunty/bN.png')),
  bP: createStauntyPiece(require('../../../assets/pieces/staunty/bP.png')),
} satisfies PieceRenderers
