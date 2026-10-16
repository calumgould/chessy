import { type BoardAnnotation, Chessboard } from '@vibechess/chessboard-native'
import { useWindowDimensions, View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { IconButton, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import { AnalysisPanel } from '@/components/chess/AnalysisPanel'
import { CheckmateBadges } from '@/components/chess/CheckmateBadges'
import { HistoryControls } from '@/components/chess/HistoryControls'
import { MoveHistory } from '@/components/chess/MoveHistory'
import { stauntyPieceRenderers } from '@/components/chess/StauntyPieces'
import { VectorIcon } from '@/components/common/VectorIcon'
import { useBoardController } from '@/hooks/chess/useBoardController'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { BoardRecord } from '@/types/boards'
import type { AnalysisScreenProps } from '@/types/navigation'
import type { Preferences } from '@/types/settings'
import { getBoardStatus } from '@/utils/chess/status'

import { PromotionDialog } from './PromotionDialog'

export const BoardContent = ({
  navigation,
  board,
  settings,
}: {
  navigation: AnalysisScreenProps['navigation']
  board: BoardRecord
  settings: Preferences
}) => {
  const { colors } = useAppTheme()
  const { width, fontScale } = useWindowDimensions()
  const { position, analysis, interaction, mutation, changeCursor, flipBoard, playSuggestedMove } =
    useBoardController(board, settings)
  const {
    selected,
    targets,
    promotionVisible,
    activateSquare,
    promote,
    cancelPromotion,
    error: moveError,
  } = interaction
  const { explanation } = analysis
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

  const wide = width >= 900 && fontScale < 1.4

  const openHistory = () => {
    navigation.navigate('MoveHistory')
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        key={board.id}
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={{
          flexGrow: 1,
          paddingHorizontal: Dimens.spacing.small,
          paddingVertical: Dimens.spacing.medium,
        }}
      >
        <View
          style={{
            width: '100%',
            maxWidth: Dimens.layout.detailWidth,
            alignSelf: 'center',
            gap: Dimens.spacing.medium,
          }}
        >
          <View
            style={[
              { gap: Dimens.spacing.large },
              wide && { flexDirection: 'row', alignItems: 'flex-start' },
            ]}
          >
            <View
              style={[
                {
                  width: '100%',
                  maxWidth: Dimens.layout.contentWidth,
                  alignSelf: 'center',
                  gap: Dimens.spacing.small,
                },
                wide && { flex: 1.2, alignSelf: 'flex-start' },
              ]}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  minWidth: 0,
                  backgroundColor: colors.surfaceInset,
                  borderRadius: Dimens.layout.cornerRadius / 2,
                  borderBottomWidth: 1,
                  borderBottomColor: colors.outlineVariant,
                  paddingLeft: Dimens.spacing.small,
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
                  annotations={annotations}
                  theme={{
                    lightSquare: { backgroundColor: colors.boardLight },
                    darkSquare: { backgroundColor: colors.boardDark },
                    lightSquareNotation: { color: colors.onBoardLight },
                    darkSquareNotation: { color: colors.onBoardDark },
                    destinationSquare: { boxShadow: [] },
                    selectedSquare: {
                      borderWidth: 0,
                      boxShadow: [],
                    },
                  }}
                />

                <CheckmateBadges position={position} orientation={board.orientation} />
              </View>

              <HistoryControls
                status={status}
                cursor={board.cursor}
                length={board.moves.length}
                onCursor={changeCursor}
                onFlip={flipBoard}
                canPlaySuggestedMove={Boolean(explanation) && !position.noLegalMoves}
                onPlaySuggestedMove={() => {
                  if (explanation) playSuggestedMove(explanation.bestMove)
                }}
              />

              {position.insufficientMaterial && (
                <Text variant='bodyMedium'>Draw · Insufficient material for checkmate.</Text>
              )}

              {position.threefoldClaimAvailable && (
                <Text variant='bodyMedium'>Threefold repetition · A draw can be claimed.</Text>
              )}

              {position.fiftyMoveClaimAvailable && (
                <Text variant='bodyMedium'>Fifty-move rule · A draw can be claimed.</Text>
              )}

              {mutation.error && (
                <Text accessibilityRole='alert' style={{ color: colors.error }}>
                  {mutation.error}
                </Text>
              )}

              {moveError && (
                <Text accessibilityRole='alert' style={{ color: colors.error }}>
                  {moveError}
                </Text>
              )}
            </View>

            <View style={[{ gap: Dimens.spacing.medium, minWidth: 0 }, wide && { flex: 1 }]}>
              <AnalysisPanel {...analysis} position={position} onPlayMove={playSuggestedMove} />
            </View>
          </View>
        </View>
      </ScrollView>

      <PromotionDialog
        visible={promotionVisible}
        error={moveError}
        onPromote={promote}
        onCancel={cancelPromotion}
      />
    </SafeAreaView>
  )
}
