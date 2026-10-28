import { useState } from 'react'
import { ScrollView, View } from 'react-native'
import { Button, Text } from 'react-native-paper'

import GameResultCard from '@/components/chess/history/GameResultCard'
import ReviewGradeBadge from '@/components/chess/review/ReviewGradeBadge'
import ErrorView from '@/components/common/ErrorView'
import IconButton from '@/components/common/IconButton'
import LoadingView from '@/components/common/LoadingView'
import RaisedPanel from '@/components/common/RaisedPanel'
import VectorIcon from '@/components/common/VectorIcon'
import type useBoardAnalysis from '@/hooks/chess/useBoardAnalysis'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import { useCommonStyles } from '@/theme/styles'
import type { BoardPosition } from '@/types/boards'
import { describeWhiteScore } from '@/utils/chess/analysis/explanations'
import { formatEvalLoss, formatWhiteScore } from '@/utils/chess/analysis/formatScore'
import { gameResultDescriptions } from '@/utils/chess/game/gameResultDescription'
import formatLabel from '@/utils/formatLabel'

import EvaluationHeading from './EvaluationHeading'

type Props = ReturnType<typeof useBoardAnalysis> & {
  position: BoardPosition
  onPlayMove: (uci: string) => void
}

type Explanation = NonNullable<Props['explanation']>
type CardProps = Pick<Props, 'position' | 'onPlayMove'> & {
  line: Explanation['lines'][number]
  index: number
  grade?: Explanation['gradedMoves'][number]['grade']
  lossCp?: number
}

const SuggestionCard = ({ line, index, grade, lossCp, position, onPlayMove }: CardProps) => {
  const { colors } = useAppTheme()
  const commonStyles = useCommonStyles()

  return (
    <View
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
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Dimens.margin.small }}>
          {grade ? <ReviewGradeBadge grade={grade} /> : null}

          <Text
            testID={line.rank === 1 ? 'suggested-move' : undefined}
            variant='titleMedium'
            style={{ color: colors.primary }}
          >
            {`${grade ? formatLabel(grade) : line.rank === 1 ? 'Best' : line.rank} · ${line.san[0]}`}
          </Text>
        </View>

        <Text
          testID={line.rank === 1 ? 'analysis-score' : undefined}
          variant='labelMedium'
          style={commonStyles.evaluationPill}
        >
          {`After this move: ${formatWhiteScore(line.score, position.turn)}`}
        </Text>
      </View>

      {lossCp !== undefined ? (
        <Text
          variant='labelMedium'
          style={[commonStyles.evaluationPill, { alignSelf: 'flex-start' }]}
        >
          {formatEvalLoss(lossCp)}
        </Text>
      ) : null}

      <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
        {describeWhiteScore(line.score, position.turn)}
      </Text>

      <Text variant='bodySmall'>{line.description}</Text>

      {line.facts.length > 0 ? (
        <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
          {line.facts.join(' ')}
        </Text>
      ) : null}

      <Text variant='labelSmall' style={{ color: colors.onSurfaceVariant }}>
        Possible continuation
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Dimens.margin.small }}>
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
          testID={`analysis-play-${line.rank}`}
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
  )
}

const MovesByGrade = ({
  moves,
  position,
  onPlayMove,
}: Pick<Props, 'position' | 'onPlayMove'> & {
  moves: Explanation['gradedMoves']
}) => {
  const [expanded, setExpanded] = useState(false)

  return (
    <View style={{ gap: Dimens.margin.small }}>
      <Button
        onPress={() => setExpanded(value => !value)}
        icon={expanded ? 'chevron-up' : 'chevron-down'}
      >
        Moves by grade
      </Button>

      {expanded ? (
        <>
          {moves.map((line, index) => (
            <SuggestionCard
              key={line.grade}
              line={line}
              grade={line.grade}
              lossCp={line.lossCp}
              index={index}
              position={position}
              onPlayMove={onPlayMove}
            />
          ))}
        </>
      ) : null}
    </View>
  )
}

const AnalysisPanel = ({ snapshot, explanation, rejected, retry, position, onPlayMove }: Props) => {
  if (position.noLegalMoves) {
    const reason = position.checkmate ? 'checkmate' : 'stalemate'

    return (
      <GameResultCard
        title={formatLabel(reason)}
        result={position.checkmate ? (position.turn === 'white' ? '0-1' : '1-0') : '1/2-1/2'}
        description={gameResultDescriptions[reason]}
        crowned={position.checkmate}
        statusTestID='analysis-status'
      />
    )
  }

  return (
    <RaisedPanel>
      <EvaluationHeading title='Suggested moves' />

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
            <SuggestionCard
              key={line.rank}
              line={line}
              lossCp={line.lossCp}
              index={index}
              position={position}
              onPlayMove={onPlayMove}
            />
          ))}

          {explanation.gradedMoves.length > 0 ? (
            <MovesByGrade
              key={JSON.stringify(snapshot.identity)}
              moves={explanation.gradedMoves}
              position={position}
              onPlayMove={onPlayMove}
            />
          ) : null}
        </>
      )}
    </RaisedPanel>
  )
}

export default AnalysisPanel
