import { StyleSheet, View } from 'react-native'
import { Text } from 'react-native-paper'

import gradeSymbols from '@/constants/reviewGrades'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { MoveGrade } from '@/types/games'
import type { countReviewGrades } from '@/utils/chess/review/reviewPresentation'
import formatLabel from '@/utils/formatLabel'

import ReviewGradeBadge from './ReviewGradeBadge'

const GameReviewSummary = ({ counts }: { counts: ReturnType<typeof countReviewGrades> }) => {
  const { colors } = useAppTheme()
  const gradeColors: Record<MoveGrade, string> = {
    brilliant: colors.reviewBrilliant,
    great: colors.reviewGreat,
    book: colors.reviewBook,
    best: colors.primary,
    excellent: colors.primary,
    good: colors.onPrimaryContainer,
    inaccuracy: colors.boardArrow,
    mistake: colors.reviewMistake,
    miss: colors.reviewBlunder,
    blunder: colors.reviewBlunder,
    unavailable: colors.onSurfaceVariant,
  }

  return (
    <View style={{ gap: Dimens.margin.medium }}>
      <Text variant='headlineMedium' accessibilityRole='header'>
        Game Review
      </Text>

      <View
        style={[
          styles.row,
          {
            paddingBottom: Dimens.padding.medium,
            borderBottomWidth: StyleSheet.hairlineWidth,
            borderBottomColor: colors.outlineVariant,
          },
        ]}
      >
        <Text variant='titleSmall' style={[styles.label, { color: colors.onSurfaceVariant }]}>
          Moves
        </Text>

        <Text variant='titleSmall' style={styles.columnHeading}>
          White
        </Text>

        <View style={styles.badge} />

        <Text variant='titleSmall' style={styles.columnHeading}>
          Black
        </Text>
      </View>

      <View style={{ gap: Dimens.margin.small }}>
        {(Object.keys(gradeSymbols) as MoveGrade[]).map(grade => (
          <View key={grade} style={styles.row}>
            <Text variant='titleMedium' style={styles.label}>
              {formatLabel(grade)}
            </Text>

            <Text variant='headlineMedium' style={[styles.count, { color: gradeColors[grade] }]}>
              {counts.white[grade]}
            </Text>

            <View style={styles.badge}>
              <ReviewGradeBadge grade={grade} size={32} />
            </View>

            <Text variant='headlineMedium' style={[styles.count, { color: gradeColors[grade] }]}>
              {counts.black[grade]}
            </Text>
          </View>
        ))}
      </View>
    </View>
  )
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: 44,
  },
  label: {
    flex: 2,
  },
  columnHeading: {
    flex: 1,
    textAlign: 'center',
  },
  badge: {
    width: 32,
    alignItems: 'center',
  },
  count: {
    flex: 1,
    textAlign: 'center',
    fontVariant: ['tabular-nums'],
  },
})

export default GameReviewSummary
