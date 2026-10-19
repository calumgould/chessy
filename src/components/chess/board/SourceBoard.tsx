import { type BoardAnnotation, Chessboard } from '@vibechess/chessboard-native'
import { useState } from 'react'
import { Image, View } from 'react-native'

import ReviewGradeBadge from '@/components/chess/review/ReviewGradeBadge'
import useAppTheme from '@/hooks/theme/useAppTheme'
import getReviewGradeColor from '@/theme/getReviewGradeColor'
import type { BoardOrientation } from '@/types/boards'
import type { MoveGrade, MoveOverlay, SourceFrame } from '@/types/games'
import { squarePlacement } from '@/utils/chess/review/reviewPresentation'

import CheckmateBadges from './CheckmateBadges'
import { stauntyPieceRenderers, stauntyPieceSources } from './StauntyPieces'

const SourceBoard = ({
  boardId,
  frame,
  orientation,
  overlay,
  grade,
  animateMoves = false,
}: {
  boardId: string
  frame: SourceFrame
  orientation: BoardOrientation
  overlay?: MoveOverlay
  grade?: MoveGrade
  animateMoves?: boolean
}) => {
  const { colors } = useAppTheme()

  const [size, setSize] = useState(0)
  const gradeBadgeSize = Math.min(26, size / 16)

  const actual = frame.lastMove
  const preferred = overlay?.preferred
  const highlightColor = grade ? `${getReviewGradeColor(grade, colors)}99` : colors.boardHighlight

  const annotations: BoardAnnotation[] = actual
    ? [
        {
          id: 'source-from',
          type: 'square',
          square: actual.slice(0, 2),
          color: highlightColor,
          layer: 'belowPieces',
        },
        {
          id: 'source-to',
          type: 'square',
          square: actual.slice(2, 4),
          color: highlightColor,
          layer: 'belowPieces',
        },
      ]
    : []

  if (actual && !grade) {
    annotations.push({
      id: 'source-move',
      type: 'arrow',
      from: actual.slice(0, 2),
      to: actual.slice(2, 4),
      color: colors.boardArrow,
    })
  }

  if (preferred) {
    annotations.push({
      id: 'preferred-move',
      type: 'arrow',
      from: preferred.uci.slice(0, 2),
      to: preferred.uci.slice(2, 4),
      color: colors.primary,
    })
  }

  return (
    <View
      testID='review-board-space'
      style={{ flex: 1, minHeight: 0, alignItems: 'center', justifyContent: 'center' }}
      onLayout={event => {
        const { width, height } = event.nativeEvent.layout

        setSize(Math.max(0, Math.min(width, height)))
      }}
    >
      {size > 0 ? (
        <View
          testID='review-source-board'
          pointerEvents='none'
          style={{ width: size, height: size }}
        >
          <Chessboard
            key={boardId}
            boardId={boardId}
            position={frame.fen}
            orientation={orientation}
            pieceRenderers={stauntyPieceRenderers}
            annotations={annotations}
            interactionPermissions={{ drag: false }}
            transitionDurationMs={animateMoves ? 160 : 0}
            theme={{
              lightSquare: { backgroundColor: colors.boardLight },
              darkSquare: { backgroundColor: colors.boardDark },
              lightSquareNotation: { color: colors.boardDark },
              darkSquareNotation: { color: colors.boardLight },
              fileNotation: { fontSize: 10, lineHeight: 11, bottom: 1, right: 1 },
              rankNotation: { fontSize: 10, lineHeight: 11, top: 1, left: 1 },
            }}
          />

          <CheckmateBadges
            position={frame.position}
            orientation={orientation}
            size={Math.min(24, size / 16)}
          />

          {preferred ? (
            <View
              testID='review-better-ghost'
              style={{
                position: 'absolute',
                ...squarePlacement(preferred.uci.slice(2, 4), orientation),
                width: '12.5%',
                height: '12.5%',
                opacity: 0.45,
              }}
            >
              <Image
                source={stauntyPieceSources[preferred.color][preferred.piece]}
                resizeMode='contain'
                style={{ width: '100%', height: '100%' }}
              />
            </View>
          ) : null}

          {actual && grade ? (
            <View
              testID='review-move-grade'
              style={{
                position: 'absolute',
                ...squarePlacement(actual.slice(2, 4), orientation),
                width: '12.5%',
                height: '12.5%',
                alignItems: 'flex-end',
                transform: [
                  { translateX: gradeBadgeSize / 2 },
                  { translateY: -gradeBadgeSize / 2 },
                ],
              }}
            >
              <ReviewGradeBadge grade={grade} size={gradeBadgeSize} />
            </View>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

export default SourceBoard
