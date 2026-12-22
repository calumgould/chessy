import { StyleSheet, View } from 'react-native'

import { Text } from '@/components/ui'
import gradeSymbols from '@/constants/reviewGrades'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardPlayers } from '@/types/boards'
import type { MoveGrade } from '@/types/games'
import type { countReviewGrades } from '@/utils/chess/review/reviewPresentation'
import formatLabel from '@/utils/formatLabel'

import ReviewGradeBadge from './ReviewGradeBadge'

type Props = {
  counts: ReturnType<typeof countReviewGrades>
  players?: Partial<BoardPlayers> | null
}

const GameReviewSummary = ({ counts, players }: Props) => {
  const { colors } = useAppTheme()

  return (
    <View style={{ gap: Dimens.margin.medium }}>
      <View
        style={[
          styles.row,
          {
            paddingBottom: Dimens.padding.small,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.outlineVariant,
          },
        ]}
      >
        <Text variant='titleSmall' tone='muted' style={styles.label}>
          Moves
        </Text>

        <View style={styles.columnHeading}>
          <Text variant='titleSmall'>White</Text>

          {players?.whitePlayer ? (
            <Text
              variant='bodySmall'
              numberOfLines={2}
              tone='muted'
              style={{ textAlign: 'center' }}
            >
              {players.whitePlayer}
            </Text>
          ) : null}
        </View>

        <View style={styles.badge} />

        <View style={styles.columnHeading}>
          <Text variant='titleSmall'>Black</Text>

          {players?.blackPlayer ? (
            <Text
              variant='bodySmall'
              numberOfLines={2}
              tone='muted'
              style={{ textAlign: 'center' }}
            >
              {players.blackPlayer}
            </Text>
          ) : null}
        </View>
      </View>

      <View style={{ gap: Dimens.margin.small }}>
        {(Object.keys(gradeSymbols) as MoveGrade[]).map((grade) => {
          const color = colors.onSurface

          return (
            <View key={grade} style={styles.row}>
              <Text variant='titleMedium' style={styles.label}>
                {formatLabel(grade)}
              </Text>

              <Text variant='headlineSmall' semibold style={[styles.count, { color }]}>
                {counts.white[grade]}
              </Text>

              <View style={styles.badge}>
                <ReviewGradeBadge grade={grade} size={28} />
              </View>

              <Text variant='headlineSmall' semibold style={[styles.count, { color }]}>
                {counts.black[grade]}
              </Text>
            </View>
          )
        })}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 36,
  },
  label: {
    flex: 2,
  },
  columnHeading: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
  },
  badge: {
    width: 28,
    alignItems: 'center',
  },
  count: {
    flex: 1,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
})

export default GameReviewSummary
