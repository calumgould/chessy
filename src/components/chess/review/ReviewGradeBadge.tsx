import { View } from 'react-native'
import { Text } from 'react-native-paper'

import VectorIcon from '@/components/common/VectorIcon'
import gradeSymbols from '@/constants/reviewGrades'
import useAppTheme from '@/hooks/theme/useAppTheme'
import type { MoveGrade } from '@/types/games'
import type { VectorIconName } from '@/types/icons'

const icons: Partial<Record<MoveGrade, VectorIconName>> = {
  book: 'book-open-variant',
  best: 'star',
  excellent: 'check-all',
  good: 'check',
}

const ReviewGradeBadge = ({ grade, size = 26 }: { grade: MoveGrade; size?: number }) => {
  const { colors, fonts } = useAppTheme()

  const backgrounds: Record<MoveGrade, string> = {
    brilliant: colors.reviewBrilliant,
    great: colors.reviewGreat,
    book: colors.reviewBook,
    best: colors.primary,
    excellent: colors.primaryContainer,
    good: colors.primaryContainer,
    inaccuracy: colors.boardArrow,
    mistake: colors.reviewMistake,
    miss: colors.reviewBlunder,
    blunder: colors.reviewBlunder,
    unavailable: colors.surfaceVariant,
  }

  const foreground =
    grade === 'good' || grade === 'excellent' || grade === 'unavailable'
      ? colors.onSurface
      : colors.onBoardArrow

  const symbol = gradeSymbols[grade] ?? '–'
  const icon = icons[grade]

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: backgrounds[grade],
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {icon ? (
        <VectorIcon name={icon} size={(size * 17) / 26} color={foreground} />
      ) : (
        <Text
          variant='labelMedium'
          style={{
            color: foreground,
            fontSize: (size * fonts.labelMedium.fontSize) / 26,
            lineHeight: (size * fonts.labelMedium.lineHeight) / 26,
          }}
        >
          {symbol}
        </Text>
      )}
    </View>
  )
}

export default ReviewGradeBadge
