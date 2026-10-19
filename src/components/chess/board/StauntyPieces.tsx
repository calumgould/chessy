import type { PieceRenderer, PieceRenderers } from '@vibechess/chessboard-native'
import { Image, type ImageSourcePropType, View } from 'react-native'

const createStauntyPiece = (source: ImageSourcePropType): PieceRenderer => {
  const StauntyPiece: PieceRenderer = ({ size }) => (
    <View pointerEvents='none' style={{ width: size, height: size }}>
      <Image source={source} resizeMode='contain' style={{ width: size, height: size }} />
    </View>
  )

  return StauntyPiece
}

export const stauntyPieceSources = {
  w: {
    k: require('../../../../assets/pieces/staunty/wK.png'),
    q: require('../../../../assets/pieces/staunty/wQ.png'),
    r: require('../../../../assets/pieces/staunty/wR.png'),
    b: require('../../../../assets/pieces/staunty/wB.png'),
    n: require('../../../../assets/pieces/staunty/wN.png'),
    p: require('../../../../assets/pieces/staunty/wP.png'),
  },
  b: {
    k: require('../../../../assets/pieces/staunty/bK.png'),
    q: require('../../../../assets/pieces/staunty/bQ.png'),
    r: require('../../../../assets/pieces/staunty/bR.png'),
    b: require('../../../../assets/pieces/staunty/bB.png'),
    n: require('../../../../assets/pieces/staunty/bN.png'),
    p: require('../../../../assets/pieces/staunty/bP.png'),
  },
}

export const stauntyPieceRenderers = {
  wK: createStauntyPiece(stauntyPieceSources.w.k),
  wQ: createStauntyPiece(stauntyPieceSources.w.q),
  wR: createStauntyPiece(stauntyPieceSources.w.r),
  wB: createStauntyPiece(stauntyPieceSources.w.b),
  wN: createStauntyPiece(stauntyPieceSources.w.n),
  wP: createStauntyPiece(stauntyPieceSources.w.p),
  bK: createStauntyPiece(stauntyPieceSources.b.k),
  bQ: createStauntyPiece(stauntyPieceSources.b.q),
  bR: createStauntyPiece(stauntyPieceSources.b.r),
  bB: createStauntyPiece(stauntyPieceSources.b.b),
  bN: createStauntyPiece(stauntyPieceSources.b.n),
  bP: createStauntyPiece(stauntyPieceSources.b.p),
} satisfies PieceRenderers
