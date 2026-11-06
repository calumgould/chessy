import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { useIsFocused } from '@react-navigation/native'
import { type BoardAnnotation, Chessboard } from '@vibechess/chessboard-native'
import { useEffect, useRef, useState } from 'react'
import { AppState, ScrollView, View } from 'react-native'
import { Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-screens/experimental'

import EvaluationBar from '@/components/chess/analysis/EvaluationBar'
import LastMoveFeedback from '@/components/chess/analysis/LastMoveFeedback'
import MoveFeedback from '@/components/chess/analysis/MoveFeedback'
import CheckmateBadges from '@/components/chess/board/CheckmateBadges'
import MoveGradeOverlay from '@/components/chess/board/MoveGradeOverlay'
import { stauntyPieceRenderers } from '@/components/chess/board/StauntyPieces'
import HistoryControls from '@/components/chess/history/HistoryControls'
import MoveHistory from '@/components/chess/history/MoveHistory'
import Button from '@/components/common/Button'
import IconButton from '@/components/common/IconButton'
import VectorIcon from '@/components/common/VectorIcon'
import SuggestedMovesModal from '@/components/modals/SuggestedMovesModal'
import useBoardController from '@/hooks/chess/useBoardController'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardRecord } from '@/types/boards'
import type { OnMoveFeedback } from '@/types/feedback'
import type { AnalysisScreenProps } from '@/types/navigation'
import type { Preferences } from '@/types/settings'
import gamePlayersLabel from '@/utils/chess/game/gamePlayersLabel'
import { reviewEvaluation } from '@/utils/chess/review/reviewPresentation'

import PromotionDialog from './PromotionDialog'

const BoardContent = ({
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

  const focused = useIsFocused()

  const suggestions = useRef<BottomSheetModal>(null)

  useEffect(() => {
    if (!focused) suggestions.current?.dismiss()
  }, [focused])

  const {
    position,
    readOnly,
    analysis,
    interaction,
    changeCursor,
    completeGame,
    flipBoard,
    playSuggestedMove,
  } = useBoardController(board, settings, onFeedback)

  const { selected, targets, promotionVisible, activateSquare, promote, cancelPromotion } =
    interaction

  const { explanation } = analysis
  const reviewedMove =
    analysis.lastMoveFeedback?.status === 'ready' ? analysis.lastMoveFeedback.move : null
  const lastMove = position.moves.at(-1)
  const evaluationLoading =
    focused &&
    AppState.currentState === 'active' &&
    !readOnly &&
    !position.noLegalMoves &&
    !position.insufficientMaterial &&
    (analysis.snapshot.status === 'analyzing' ||
      (analysis.snapshot.status === 'idle' && analysis.snapshot.identity === null))

  const playersLabel = gamePlayersLabel(board)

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

  const evaluation = reviewEvaluation(
    explanation?.lines.find(line => line.rank === 1)?.score,
    board.cursor,
    position.checkmate
      ? position.turn === 'white'
        ? 'black-wins'
        : 'white-wins'
      : position.stalemate || position.insufficientMaterial
        ? 'draw'
        : null
  )

  return (
    <SafeAreaView
      edges={{ left: true, right: true, bottom: true }}
      style={{ flex: 1, backgroundColor: colors.background }}
    >
      <View
        key={board.id}
        style={{
          flex: 1,
          minHeight: 0,
          width: '100%',
          maxWidth: Dimens.contentWidth,
          alignSelf: 'center',
          paddingHorizontal: Dimens.padding.small,
          paddingVertical: Dimens.padding.small,
          gap: Dimens.margin.small,
        }}
      >
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 1 }}
          contentContainerStyle={{ gap: Dimens.margin.medium }}
          showsVerticalScrollIndicator={false}
          alwaysBounceVertical={false}
          contentInsetAdjustmentBehavior='never'
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Dimens.margin.small }}>
            <View style={{ flex: 1 }}>
              <EvaluationBar key={board.id} evaluation={evaluation} loading={evaluationLoading} />
            </View>

            <IconButton
              testID='open-suggested-moves'
              icon={({ color, size }) => (
                <VectorIcon name='lightbulb-outline' color={color} size={size} />
              )}
              iconColor={colors.primary}
              style={{ width: 44, height: 44, margin: 0 }}
              onPress={() => suggestions.current?.present()}
            />
          </View>

          {analysis.lastMoveSan ? (
            <LastMoveFeedback
              feedback={
                analysis.lastMoveFeedback ?? {
                  status: 'idle',
                  move: null,
                  error: evaluation.description,
                }
              }
              san={analysis.lastMoveSan}
              ply={board.cursor}
              onRetry={analysis.retryLastMove}
            />
          ) : (
            <MoveFeedback move={null} />
          )}

          <View
            testID='chessboard-host'
            collapsable={false}
            style={{ width: '100%', aspectRatio: 1, flexShrink: 0 }}
            onLayout={event => {
              setBoardSize(event.nativeEvent.layout.width)
            }}
          >
            {boardSize > 0 ? (
              <View style={{ width: boardSize, height: boardSize }}>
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
                    lightSquareNotation: { color: colors.onBoardLight },
                    darkSquareNotation: { color: colors.onBoardDark },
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
            ) : null}
          </View>

          {position.insufficientMaterial ? (
            <Text variant='bodyMedium'>Draw · Insufficient material for checkmate.</Text>
          ) : null}

          {position.threefoldClaimAvailable ? (
            <Text variant='bodyMedium'>Threefold repetition · A draw can be claimed.</Text>
          ) : null}

          {position.fiftyMoveClaimAvailable ? (
            <Text variant='bodyMedium'>Fifty-move rule · A draw can be claimed.</Text>
          ) : null}
        </ScrollView>

        {position.checkmate && board.cursor === board.moves.length && !readOnly ? (
          <Button testID='complete-game' variant='raised' onPress={completeGame}>
            Complete game
          </Button>
        ) : null}

        <MoveHistory key={board.id} board={board} onCursor={changeCursor} compact />

        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Dimens.margin.small }}>
          {playersLabel ? (
            <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
              {playersLabel}
            </Text>
          ) : null}

          <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
            {`Created ${new Date(board.createdAt).toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}`}
          </Text>
        </View>

        <HistoryControls
          compact
          status=''
          cursor={board.cursor}
          lastPly={board.moves.length}
          onCursor={changeCursor}
          onFlip={flipBoard}
          canPlaySuggestedMove={Boolean(explanation) && !position.noLegalMoves}
          onPlaySuggestedMove={() => {
            if (explanation) playSuggestedMove(explanation.bestMove)
          }}
        />
      </View>

      <SuggestedMovesModal
        ref={suggestions}
        {...analysis}
        position={position}
        onPlayMove={uci => {
          playSuggestedMove(uci)
          suggestions.current?.dismiss()
        }}
      />

      <PromotionDialog visible={promotionVisible} onPromote={promote} onCancel={cancelPromotion} />
    </SafeAreaView>
  )
}

export default BoardContent
