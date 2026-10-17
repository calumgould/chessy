import { View } from 'react-native'
import { Text } from 'react-native-paper'

import { VectorIcon } from '@/components/common/VectorIcon'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import type { MoveGrade } from '@/types/games'

export const gradeLabels: Record<MoveGrade, string> = {
  best: 'Best',
  good: 'Good',
  inaccuracy: 'Inaccuracy',
  mistake: 'Mistake',
  blunder: 'Blunder',
  unavailable: 'Unavailable',
}

export const ReviewGradeBadge = ({ grade, size = 26 }: { grade: MoveGrade; size?: number }) => {
  const { colors } = useAppTheme()
  const backgrounds: Record<MoveGrade, string> = {
    best: colors.primary,
    good: colors.primaryContainer,
    inaccuracy: colors.boardArrow,
    mistake: colors.reviewMistake,
    blunder: colors.reviewBlunder,
    unavailable: colors.surfaceVariant,
  }
  const foreground =
    grade === 'good' || grade === 'unavailable' ? colors.onSurface : colors.onBoardArrow
  const symbol =
    grade === 'inaccuracy' ? '?!' : grade === 'mistake' ? '?' : grade === 'blunder' ? '??' : '–'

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
      {grade === 'best' || grade === 'good' ? (
        <VectorIcon
          name={grade === 'best' ? 'star' : 'check'}
          size={(size * 17) / 26}
          color={foreground}
        />
      ) : (
        <Text
          variant='labelMedium'
          style={{
            color: foreground,
            fontWeight: '800',
            fontSize: (size * 12) / 26,
            lineHeight: (size * 16) / 26,
          }}
        >
          {symbol}
        </Text>
      )}
    </View>
  )
}
