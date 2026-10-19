import { ScrollView, View } from 'react-native'
import { Text } from 'react-native-paper'

import GameResultCard from '@/components/chess/history/GameResultCard'
import ErrorView from '@/components/common/ErrorView'
import IconButton from '@/components/common/IconButton'
import LoadingView from '@/components/common/LoadingView'
import RaisedPanel from '@/components/common/RaisedPanel'
import VectorIcon from '@/components/common/VectorIcon'
import type useBoardAnalysis from '@/hooks/chess/useBoardAnalysis'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardPosition } from '@/types/boards'
import { formatWhiteScore } from '@/utils/chess/analysis/formatScore'
import { getOppositeOrientation } from '@/utils/chess/board/orientation'
import { gameResultDescriptions } from '@/utils/chess/game/gameResultDescription'
import formatLabel from '@/utils/formatLabel'

type Props = ReturnType<typeof useBoardAnalysis> & {
  position: BoardPosition
  onPlayMove: (uci: string) => void
}

const AnalysisPanel = ({ snapshot, explanation, rejected, retry, position, onPlayMove }: Props) => {
  const theme = useAppTheme()
  const { colors } = theme

  if (position.noLegalMoves) {
    const reason = position.checkmate ? 'checkmate' : 'stalemate'

    return (
      <GameResultCard
        title={formatLabel(reason)}
        winner={
          position.checkmate ? `${formatLabel(getOppositeOrientation(position.turn))} wins` : 'Draw'
        }
        description={gameResultDescriptions[reason]}
        crowned={position.checkmate}
        statusTestID='analysis-status'
      />
    )
  }

  return (
    <RaisedPanel>
      <Text variant='titleMedium' style={{ color: colors.onSurfaceVariant }}>
        Suggested moves
      </Text>

      {snapshot.status === 'error' || rejected ? (
        <ErrorView
          title='Analysis unavailable'
          titleTestID='analysis-status'
          description={
            rejected
              ? 'The engine returned no valid legal continuation.'
              : (snapshot.error ?? undefined)
          }
          onRetry={retry}
          retryLabel='Retry analysis'
          retryButtonProps={{ testID: 'analysis-retry', mode: 'outlined' }}
        />
      ) : !explanation ? (
        <LoadingView />
      ) : (
        <>
          {explanation.lines.map((line, index) => (
            <View
              key={line.rank}
              style={{
                gap: Dimens.margin.small,
                paddingTop: index === 0 ? 0 : Dimens.padding.medium,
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
                  gap: Dimens.margin.small,
                }}
              >
                <Text
                  testID={line.rank === 1 ? 'suggested-move' : undefined}
                  variant='titleMedium'
                  style={{ color: colors.primary }}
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
                    borderRadius: Dimens.radius.small,
                    paddingHorizontal: Dimens.padding.small,
                    paddingVertical: Dimens.padding.small / 2,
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
                style={{ flexDirection: 'row', alignItems: 'center', gap: Dimens.margin.small }}
              >
                <ScrollView
                  showsVerticalScrollIndicator={false}
                  showsHorizontalScrollIndicator={false}
                  testID={line.rank === 1 ? 'analysis-continuation' : undefined}
                  horizontal
                  style={{ flex: 1, minWidth: 0 }}
                  contentContainerStyle={{
                    alignItems: 'center',
                    gap: Dimens.margin.small / 2,
                    paddingVertical: Dimens.padding.small,
                  }}
                >
                  {line.san.map((san, ply) => (
                    <Text
                      key={ply}
                      variant={ply === 0 ? 'titleSmall' : 'bodyMedium'}
                      style={{
                        color: colors.onSurface,
                        backgroundColor: colors.surfaceInset,
                        borderRadius: Dimens.radius.small,
                        paddingHorizontal: Dimens.padding.small,
                        paddingVertical: Dimens.padding.small / 2,
                      }}
                    >
                      {san}
                    </Text>
                  ))}
                </ScrollView>

                <IconButton
                  variant='raised'
                  icon={({ size, color }) => <VectorIcon name='play' size={size} color={color} />}
                  style={{
                    flexShrink: 0,
                    margin: 0,
                    marginHorizontal: Dimens.margin.small / 2,
                  }}
                  onPress={() => onPlayMove(line.uci)}
                />
              </View>
            </View>
          ))}
        </>
      )}
    </RaisedPanel>
  )
}

export default AnalysisPanel
