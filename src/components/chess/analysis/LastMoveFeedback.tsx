import { View } from 'react-native'
import { ActivityIndicator, Button, Text } from 'react-native-paper'

import ReviewGradeBadge from '@/components/chess/review/ReviewGradeBadge'
import RaisedPanel from '@/components/common/RaisedPanel'
import type { LastMoveFeedbackState } from '@/hooks/chess/useBoardAnalysis'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import { useCommonStyles } from '@/theme/styles'
import { formatWhiteScore } from '@/utils/chess/analysis/formatScore'
import { formatMoveLabel } from '@/utils/chess/history/formatMoveLabel'
import formatLabel from '@/utils/formatLabel'

const LastMoveFeedback = ({
  feedback,
  san,
  ply,
  onRetry,
}: {
  feedback: LastMoveFeedbackState
  san: string
  ply: number
  onRetry: () => void
}) => {
  const { colors } = useAppTheme()
  const commonStyles = useCommonStyles()
  const { move, status } = feedback

  return (
    <RaisedPanel>
      <Text variant='titleMedium' style={{ color: colors.onSurfaceVariant }}>
        Last move
      </Text>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: Dimens.margin.small }}>
        {move ? <ReviewGradeBadge grade={move.grade} /> : null}

        {status === 'analyzing' ? <ActivityIndicator size='small' /> : null}

        <Text variant='titleMedium' style={{ flexShrink: 1 }}>
          {`${formatMoveLabel(ply, san, { numberBlackMoves: true })}${move ? ` · ${formatLabel(move.grade)}` : ''}`}
        </Text>
      </View>

      {move ? (
        <>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Dimens.margin.medium }}>
            <Text variant='labelMedium' style={commonStyles.evaluationPill}>
              {move.lossCp === null
                ? 'Drop unavailable'
                : `Drop: ${(move.lossCp / 100).toFixed(2)} pawns`}
            </Text>

            {move.preferredSan && move.preferredSan !== move.playedSan ? (
              <Text variant='bodySmall'>Better move: {move.preferredSan}</Text>
            ) : null}

            {move.afterScore ? (
              <Text variant='labelMedium' style={commonStyles.evaluationPill}>
                {formatWhiteScore(move.afterScore, move.side)}
              </Text>
            ) : null}
          </View>

          <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
            {move.description}
          </Text>
        </>
      ) : (
        <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
          {feedback.error ??
            (status === 'idle'
              ? 'Open this board to resume feedback.'
              : status === 'analyzing'
                ? 'Analyzing last move…'
                : 'No comparable move evidence.')}
        </Text>
      )}

      {status === 'error' || status === 'unavailable' ? (
        <Button compact onPress={onRetry} style={{ alignSelf: 'flex-start' }}>
          Retry move feedback
        </Button>
      ) : null}
    </RaisedPanel>
  )
}

export default LastMoveFeedback
