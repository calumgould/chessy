import { View } from 'react-native'
import { Text } from 'react-native-paper'

import { Dimens } from '@/theme/dimens'
import type { MoveGrade } from '@/types/games'
import type { countReviewGrades } from '@/utils/chess/reviewPresentation'

import { gradeLabels, ReviewGradeBadge } from './ReviewGradeBadge'

export const GameReviewSummary = ({ counts }: { counts: ReturnType<typeof countReviewGrades> }) => {
  return (
    <View style={{ gap: Dimens.spacing.medium }}>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text variant='labelLarge' style={{ flex: 2 }}>
          Moves
        </Text>

        <Text variant='labelLarge' style={{ flex: 1, textAlign: 'center' }}>
          White
        </Text>

        <Text variant='labelLarge' style={{ flex: 1, textAlign: 'center' }}>
          Black
        </Text>
      </View>

      {(Object.keys(gradeLabels) as MoveGrade[]).map(grade => (
        <View key={grade} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <View
            style={{
              flex: 2,
              flexDirection: 'row',
              alignItems: 'center',
              gap: Dimens.spacing.small,
            }}
          >
            <ReviewGradeBadge grade={grade} />

            <Text variant='bodyMedium'>{gradeLabels[grade]}</Text>
          </View>

          <Text variant='titleMedium' style={{ flex: 1, textAlign: 'center' }}>
            {counts.white[grade]}
          </Text>

          <Text variant='titleMedium' style={{ flex: 1, textAlign: 'center' }}>
            {counts.black[grade]}
          </Text>
        </View>
      ))}
    </View>
  )
}
