import { useWindowDimensions, View } from 'react-native'
import { Button, Text } from 'react-native-paper'

import ReviewGradeBadge from '@/components/chess/review/ReviewGradeBadge'
import IconButton from '@/components/common/IconButton'
import RaisedPanel from '@/components/common/RaisedPanel'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import { useCommonStyles } from '@/theme/styles'
import type { ReviewedMove } from '@/types/games'
import { formatWhiteScore } from '@/utils/chess/analysis/formatScore'
import { formatMoveLabel } from '@/utils/chess/history/formatMoveLabel'
import formatLabel from '@/utils/formatLabel'

const MoveFeedback = ({
  move,
  title,
  loading = false,
  summary,
  onRetry,
  retryDisabled = false,
  emptyDescription = 'Play a move to see feedback',
  onCancel,
}: {
  move: ReviewedMove | null
  title?: string
  loading?: boolean
  summary?: string
  onRetry?: () => void
  retryDisabled?: boolean
  emptyDescription?: string
  onCancel?: () => void
}) => {
  const { colors, fonts } = useAppTheme()
  const { fontScale } = useWindowDimensions()
  const commonStyles = useCommonStyles()
  const headerHeight = Math.max(
    40,
    fonts.titleSmall.lineHeight * fontScale * 2,
    (fonts.labelSmall.lineHeight + fonts.labelMedium.lineHeight) * fontScale + Dimens.padding.small
  )
  const bodyHeight = fonts.bodySmall.lineHeight * fontScale * 2

  if (loading) {
    return (
      <RaisedPanel testID='move-feedback-loading'>
        <View
          style={{
            height: headerHeight,
            flexDirection: 'row',
            alignItems: 'center',
            gap: Dimens.margin.small,
          }}
        >
          <View style={{ width: 40, alignItems: 'center' }}>
            <View
              style={{
                width: 26,
                height: 26,
                borderRadius: Dimens.radius.medium,
                backgroundColor: colors.surfaceInset,
              }}
            />
          </View>

          <View
            style={{
              flex: 1,
              height: fonts.titleSmall.lineHeight * fontScale * 2,
              borderRadius: Dimens.radius.small,
              backgroundColor: colors.surfaceInset,
            }}
          />

          <View
            style={{
              width: 80,
              height: '100%',
              borderRadius: Dimens.radius.small,
              backgroundColor: colors.surfaceInset,
            }}
          />

          {onCancel ? <IconButton icon='close' style={{ margin: 0 }} onPress={onCancel} /> : null}
        </View>

        <View
          style={{
            width: '80%',
            height: bodyHeight,
            borderRadius: Dimens.radius.small,
            backgroundColor: colors.surfaceInset,
          }}
        />
      </RaisedPanel>
    )
  }

  return (
    <RaisedPanel testID='move-feedback'>
      <View
        style={{
          minHeight: headerHeight,
          flexDirection: 'row',
          alignItems: 'center',
          gap: Dimens.margin.small,
        }}
      >
        {move ? (
          <View style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }}>
            <ReviewGradeBadge grade={move.grade} />
          </View>
        ) : null}

        <Text variant='titleSmall' numberOfLines={2} style={{ flex: 1 }}>
          {move
            ? `${formatMoveLabel(move.ply, move.playedSan, { numberBlackMoves: true })} · ${formatLabel(move.grade)}`
            : (title ?? 'Starting position')}
        </Text>

        {move ? (
          <View style={{ flexDirection: 'row', gap: Dimens.margin.small }}>
            <View style={{ alignItems: 'flex-end' }}>
              <Text variant='labelSmall' style={{ color: colors.onSurfaceVariant }}>
                Loss vs best
              </Text>

              <Text variant='labelMedium' style={commonStyles.evaluationPill}>
                {move.lossCp === null ? '—' : (move.lossCp / 100).toFixed(2)}
              </Text>
            </View>

            <View style={{ alignItems: 'flex-end' }}>
              <Text variant='labelSmall' style={{ color: colors.onSurfaceVariant }}>
                Position after
              </Text>

              <Text variant='labelMedium' style={commonStyles.evaluationPill}>
                {move.afterScore ? formatWhiteScore(move.afterScore, move.side) : '—'}
              </Text>
            </View>
          </View>
        ) : onRetry ? (
          <Button onPress={onRetry} disabled={retryDisabled} contentStyle={{ minHeight: 40 }}>
            Retry
          </Button>
        ) : null}

        {onCancel ? <IconButton icon='close' style={{ margin: 0 }} onPress={onCancel} /> : null}
      </View>

      <Text
        variant='bodySmall'
        numberOfLines={2}
        style={{ color: colors.onSurfaceVariant, minHeight: bodyHeight }}
      >
        {move?.description ?? summary ?? emptyDescription}
      </Text>
    </RaisedPanel>
  )
}

export default MoveFeedback
