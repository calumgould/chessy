import { ScrollView, View } from 'react-native'

import type { Explanation, SuggestionActions } from '@/components/chess/analysis/types/suggestions'
import ReviewGradeBadge from '@/components/chess/review/ReviewGradeBadge'
import { IconButton, Text, VectorIcon } from '@/components/ui'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import { useCommonStyles } from '@/theme/styles'
import { describeWhiteScore } from '@/utils/chess/analysis/explanations'
import { formatEvalLoss, formatWhiteScore } from '@/utils/chess/analysis/formatScore'
import formatLabel from '@/utils/formatLabel'

type CardProps = SuggestionActions & {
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

      <Text variant='bodySmall' tone='muted'>
        {describeWhiteScore(line.score, position.turn)}
      </Text>

      <Text variant='bodySmall'>{line.description}</Text>

      {line.facts.length > 0 ? (
        <Text variant='bodySmall' tone='muted'>
          {line.facts.join(' ')}
        </Text>
      ) : null}

      <Text variant='labelSmall' tone='muted'>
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

export default SuggestionCard
