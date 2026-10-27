import { type BoardAnnotation, Chessboard } from '@vibechess/chessboard-native'
import { useState } from 'react'
import { View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import AnalysisPanel from '@/components/chess/analysis/AnalysisPanel'
import LastMoveFeedback from '@/components/chess/analysis/LastMoveFeedback'
import CheckmateBadges from '@/components/chess/board/CheckmateBadges'
import MoveGradeOverlay from '@/components/chess/board/MoveGradeOverlay'
import { stauntyPieceRenderers } from '@/components/chess/board/StauntyPieces'
import HistoryControls from '@/components/chess/history/HistoryControls'
import MoveHistory from '@/components/chess/history/MoveHistory'
import IconButton from '@/components/common/IconButton'
import VectorIcon from '@/components/common/VectorIcon'
import useBoardController from '@/hooks/chess/useBoardController'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardRecord } from '@/types/boards'
import type { OnMoveFeedback } from '@/types/feedback'
import type { AnalysisScreenProps } from '@/types/navigation'
import type { Preferences } from '@/types/settings'
import { getBoardStatus } from '@/utils/chess/board/status'

import PromotionDialog from './PromotionDialog'

const BoardContent = ({
  navigation,
  board,
  settings,
  onFeedback,
}: {
  navigation: AnalysisScreenProps['navigation']
  board: BoardRecord
  onFeedback: OnMoveFeedback
  settings: Preferences
}) => {
  const { colors } = useAppTheme()

  const [boardSize, setBoardSize] = useState(0)

  const { position, analysis, interaction, changeCursor, flipBoard, playSuggestedMove } =
    useBoardController(board, settings, onFeedback)

  const { selected, targets, promotionVisible, activateSquare, promote, cancelPromotion } =
    interaction

  const { explanation } = analysis
  const reviewedMove =
    analysis.lastMoveFeedback?.status === 'ready' ? analysis.lastMoveFeedback.move : null
  const lastMove = position.moves.at(-1)

  const status = getBoardStatus(position)

  const bestMove = settings.showSuggestionArrow ? explanation?.bestMove : undefined

  const annotations: BoardAnnotation[] = [...new Set(targets)].map((square): BoardAnnotation => ({
    id: `legal-${square}`,
    type: 'square',
    square,
    shape: 'dot',
    layer: 'belowPieces',
    color: colors.boardLegalMove,
  }))

  if (selected) {
    annotations.unshift({
      id: 'selected-piece',
      type: 'square',
      square: selected,
      color: colors.boardHighlight,
      layer: 'belowPieces',
    })
  }

  if (bestMove) {
    annotations.push({
      id: 'best-move',
      type: 'arrow',
      from: bestMove.slice(0, 2),
      to: bestMove.slice(2, 4),
      color: colors.boardArrow,
    })
  }

  const openHistory = () => {
    navigation.navigate('MoveHistory')
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        key={board.id}
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: Dimens.padding.small,
          paddingVertical: Dimens.padding.medium,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: Dimens.contentWidth,
            alignSelf: 'center',
            gap: Dimens.margin.medium,
          }}
        >
          <View style={{ gap: Dimens.margin.large }}>
            <View
              style={{
                width: '100%',
                alignSelf: 'center',
                gap: Dimens.margin.small,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  minWidth: 0,
                  backgroundColor: colors.surfaceInset,
                  borderRadius: Dimens.radius.small,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.outlineVariant,
                  paddingLeft: Dimens.padding.small,
                }}
              >
                <MoveHistory key={board.id} board={board} onCursor={changeCursor} compact />

                <IconButton
                  testID='open-history'
                  iconColor={colors.onSurfaceVariant}
                  icon={({ size, color }) => (
                    <VectorIcon name='history' size={size} color={color} />
                  )}
                  onPress={openHistory}
                />
              </View>

              <View
                testID='chessboard-host'
                collapsable={false}
                style={{ width: '100%', aspectRatio: 1 }}
                onLayout={event => {
                  const { width, height } = event.nativeEvent.layout

                  setBoardSize(Math.min(width, height))
                }}
              >
                <Chessboard
                  key={board.id}
                  boardId={board.id}
                  position={position.fen}
                  pieceRenderers={stauntyPieceRenderers}
                  orientation={board.orientation}
                  selection={{ selectedSquare: selected, destinationSquares: targets }}
                  onSquareActivate={activateSquare}
                  interactionPermissions={{ drag: false }}
                  transitionDurationMs={160}
                  annotations={annotations}
                  theme={{
                    lightSquare: { backgroundColor: colors.boardLight },
                    darkSquare: { backgroundColor: colors.boardDark },
                    lightSquareNotation: { color: colors.boardDark },
                    darkSquareNotation: { color: colors.boardLight },
                    fileNotation: { fontSize: 10, lineHeight: 11, bottom: 1, right: 1 },
                    rankNotation: { fontSize: 10, lineHeight: 11, top: 1, left: 1 },
                    destinationSquare: { boxShadow: [] },
                    selectedSquare: {
                      borderWidth: 0,
                      boxShadow: [],
                    },
                  }}
                />

                <CheckmateBadges position={position} orientation={board.orientation} />

                {reviewedMove &&
                reviewedMove.ply === board.cursor &&
                lastMove === reviewedMove.playedContinuation.uci[0] ? (
                  <MoveGradeOverlay
                    testID='last-move-grade'
                    move={lastMove}
                    grade={reviewedMove.grade}
                    orientation={board.orientation}
                    boardSize={boardSize}
                  />
                ) : null}
              </View>

              <HistoryControls
                status={status}
                cursor={board.cursor}
                lastPly={board.moves.length}
                onCursor={changeCursor}
                onFlip={flipBoard}
                canPlaySuggestedMove={Boolean(explanation) && !position.noLegalMoves}
                onPlaySuggestedMove={() => {
                  if (explanation) playSuggestedMove(explanation.bestMove)
                }}
              />

              {position.insufficientMaterial ? (
                <Text variant='bodyMedium'>Draw · Insufficient material for checkmate.</Text>
              ) : null}

              {position.threefoldClaimAvailable ? (
                <Text variant='bodyMedium'>Threefold repetition · A draw can be claimed.</Text>
              ) : null}

              {position.fiftyMoveClaimAvailable ? (
                <Text variant='bodyMedium'>Fifty-move rule · A draw can be claimed.</Text>
              ) : null}
            </View>

            <View style={{ gap: Dimens.margin.medium, minWidth: 0 }}>
              {analysis.lastMoveFeedback && analysis.lastMoveSan ? (
                <LastMoveFeedback
                  feedback={analysis.lastMoveFeedback}
                  san={analysis.lastMoveSan}
                  ply={board.cursor}
                  onRetry={analysis.retryLastMove}
                />
              ) : null}

              <AnalysisPanel {...analysis} position={position} onPlayMove={playSuggestedMove} />
            </View>
          </View>
        </View>
      </ScrollView>

      <PromotionDialog visible={promotionVisible} onPromote={promote} onCancel={cancelPromotion} />
    </SafeAreaView>
  )
}

export default BoardContent
