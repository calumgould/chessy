import { useWindowDimensions, View } from 'react-native'
import { Text } from 'react-native-paper'

import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { ReviewEvaluation, ReviewedMove } from '@/types/games'
import { formatMoveLabel } from '@/utils/chess/history/formatMoveLabel'
import formatLabel from '@/utils/formatLabel'

import ReviewGradeBadge from './ReviewGradeBadge'

const GameReviewMoveFeedback = ({
  evaluation,
  move,
}: {
  evaluation: ReviewEvaluation
  move: ReviewedMove | null
}) => {
  const { colors } = useAppTheme()
  const { fontScale } = useWindowDimensions()

  return (
    <>
      <View style={{ minHeight: 40, justifyContent: 'center', paddingVertical: 6 }}>
        <View
          accessible
          accessibilityLabel={`White evaluation: ${evaluation.label}${evaluation.whiteShare === null ? ', uncertain or unavailable' : ''}`}
          style={{
            height: 28 * fontScale,
            borderRadius: 4,
            borderWidth: 1,
            borderColor: colors.outline,
            overflow: 'hidden',
            justifyContent: 'center',
            backgroundColor: evaluation.whiteShare === null ? colors.surfaceInset : '#000000',
          }}
        >
          {evaluation.whiteShare !== null ? (
            <View
              style={{
                width: `${evaluation.whiteShare * 100}%`,
                height: '100%',
                backgroundColor: '#FFFFFF',
              }}
            />
          ) : null}

          <Text
            variant='labelLarge'
            numberOfLines={1}
            style={{
              position: 'absolute',
              maxWidth: '50%',
              ...(evaluation.whiteShare !== null && evaluation.whiteShare >= 0.5
                ? { left: 8, color: '#000000' }
                : {
                    right: 8,
                    color: evaluation.whiteShare === null ? colors.onSurface : '#FFFFFF',
                  }),
            }}
          >
            {evaluation.label}
          </Text>
        </View>
      </View>

      <View
        style={{
          minHeight: 112 * fontScale,
          paddingVertical: Dimens.padding.small / 2,
          gap: Dimens.margin.small / 2,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Dimens.margin.small }}>
          {move ? <ReviewGradeBadge grade={move.grade} /> : null}

          <Text variant='titleMedium' numberOfLines={1} style={{ flexShrink: 1 }}>
            {move
              ? `${formatMoveLabel(move.ply, move.playedSan, { numberBlackMoves: true })} · ${formatLabel(move.grade)}`
              : 'Starting position'}
          </Text>
        </View>

        {move ? (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Dimens.margin.medium }}>
              {move.preferredSan && move.preferredSan !== move.playedSan ? (
                <Text variant='titleSmall'>
                  <Text variant='labelMedium' style={{ color: colors.onSurfaceVariant }}>
                    Better move:{' '}
                  </Text>

                  {move.preferredSan}
                </Text>
              ) : null}

              {move.lossCp !== null ? (
                <Text variant='titleSmall'>
                  <Text variant='labelMedium' style={{ color: colors.onSurfaceVariant }}>
                    Eval drop:{' '}
                  </Text>

                  {`${move.lossCp} cp`}
                </Text>
              ) : null}
            </View>

            <Text variant='bodySmall' numberOfLines={3} style={{ color: colors.onSurfaceVariant }}>
              {move.description}
            </Text>
          </>
        ) : null}
      </View>
    </>
  )
}

export default GameReviewMoveFeedback
