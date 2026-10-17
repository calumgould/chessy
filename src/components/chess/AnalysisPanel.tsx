import { ScrollView, View } from 'react-native'
import { Button, IconButton, Surface, Text } from 'react-native-paper'

import { LoadingView } from '@/components/common/LoadingView'
import { VectorIcon } from '@/components/common/VectorIcon'
import type { useBoardAnalysis } from '@/hooks/chess/useBoardAnalysis'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import { raisedPanelStyle, raisedPrimaryPlayStyle } from '@/theme/recipes'
import type { BoardPosition } from '@/types/boards'
import { formatWhiteScore } from '@/utils/chess/formatScore'

import { GameResultCard } from './GameResultCard'

type Props = ReturnType<typeof useBoardAnalysis> & {
  position: BoardPosition
  onPlayMove: (uci: string) => void
}

export const AnalysisPanel = ({
  snapshot,
  explanation,
  rejected,
  retry,
  position,
  onPlayMove,
}: Props) => {
  const theme = useAppTheme()
  const { colors } = theme

  if (position.noLegalMoves) {
    return (
      <GameResultCard
        title={position.checkmate ? 'Checkmate' : 'Stalemate'}
        winner={
          position.checkmate ? `${position.turn === 'white' ? 'Black' : 'White'} wins` : 'Draw'
        }
        description={
          position.checkmate
            ? 'The king is in check with no legal escape.'
            : 'The side to move is not in check, but has no legal moves.'
        }
        crowned={position.checkmate}
        statusTestID='analysis-status'
      />
    )
  }

  return (
    <Surface
      elevation={2}
      style={[
        raisedPanelStyle(theme),
        {
          padding: Dimens.spacing.medium,
          gap: Dimens.spacing.medium,
        },
      ]}
    >
      <Text variant='titleMedium' style={{ fontWeight: '700', color: colors.onSurfaceVariant }}>
        Suggested moves
      </Text>

      {snapshot.status === 'error' || rejected ? (
        <>
          <Text testID='analysis-status' style={{ color: colors.onSurfaceVariant }}>
            Analysis unavailable
          </Text>

          <Text variant='bodySmall'>
            {rejected ? 'The engine returned no valid legal continuation.' : snapshot.error}
          </Text>

          <Button testID='analysis-retry' mode='outlined' onPress={retry}>
            Retry analysis
          </Button>
        </>
      ) : explanation ? (
        <>
          {explanation.lines.map((line, index) => (
            <View
              key={line.rank}
              style={{
                gap: Dimens.spacing.small,
                paddingTop: index === 0 ? 0 : Dimens.spacing.medium,
                borderTopWidth: index === 0 ? 0 : 1,
                borderTopColor: colors.outlineVariant,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  flexWrap: 'wrap',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  gap: Dimens.spacing.small,
                }}
              >
                <Text
                  testID={line.rank === 1 ? 'suggested-move' : undefined}
                  variant='titleMedium'
                  style={{ color: colors.primary, fontWeight: '700' }}
                >
                  {`${line.rank === 1 ? 'Best' : line.rank} · ${line.san[0]}`}
                </Text>

                <Text
                  testID={line.rank === 1 ? 'analysis-score' : undefined}
                  variant='labelMedium'
                  style={{
                    flexShrink: 1,
                    color: colors.onEvaluation,
                    backgroundColor: colors.evaluation,
                    borderRadius: Dimens.layout.cornerRadius / 2,
                    paddingHorizontal: Dimens.spacing.small,
                    paddingVertical: Dimens.spacing.small / 2,
                  }}
                >
                  {formatWhiteScore(line.score, position.turn)}
                </Text>
              </View>

              <Text variant='bodySmall'>{line.description}</Text>

              {line.facts.length > 0 ? (
                <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
                  {line.facts.join(' ')}
                </Text>
              ) : null}

              <Text variant='labelSmall' style={{ color: colors.onSurfaceVariant }}>
                Possible continuation
              </Text>

              <View
                style={{ flexDirection: 'row', alignItems: 'center', gap: Dimens.spacing.small }}
              >
                <ScrollView
                  testID={line.rank === 1 ? 'analysis-continuation' : undefined}
                  horizontal
                  style={{ flex: 1, minWidth: 0 }}
                  contentContainerStyle={{
                    alignItems: 'center',
                    gap: Dimens.spacing.small / 2,
                    paddingVertical: Dimens.spacing.small,
                  }}
                >
                  {line.san.map((san, ply) => (
                    <Text
                      key={ply}
                      variant='bodyMedium'
                      style={{
                        color: colors.onSurface,
                        backgroundColor: colors.surfaceInset,
                        borderRadius: Dimens.layout.cornerRadius / 2,
                        paddingHorizontal: Dimens.spacing.small,
                        paddingVertical: Dimens.spacing.small / 2,
                        fontWeight: ply === 0 ? '700' : '500',
                      }}
                    >
                      {san}
                    </Text>
                  ))}
                </ScrollView>

                <IconButton
                  mode='contained'
                  iconColor={colors.onPrimary}
                  containerColor={colors.primary}
                  icon={({ size, color }) => <VectorIcon name='play' size={size} color={color} />}
                  style={[{ flexShrink: 0, margin: 0 }, raisedPrimaryPlayStyle(theme)]}
                  onPress={() => onPlayMove(line.uci)}
                />
              </View>
            </View>
          ))}
        </>
      ) : (
        <LoadingView />
      )}
    </Surface>
  )
}
