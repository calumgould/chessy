import FontAwesome6 from '@expo/vector-icons/FontAwesome6'
import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { View } from 'react-native'
import { Text } from 'react-native-paper'

import gradeSymbols from '@/constants/reviewGrades'
import useAppTheme from '@/hooks/theme/useAppTheme'
import getReviewGradeColor from '@/theme/getReviewGradeColor'
import type { MoveGrade } from '@/types/games'
import type { VectorIconName } from '@/types/icons'

const icons: Partial<Record<MoveGrade, VectorIconName>> = {
  best: 'star',
  excellent: 'thumb-up',
  good: 'check-bold',
  miss: 'close-thick',
  unavailable: 'minus-thick',
}

const ReviewGradeBadge = ({ grade, size = 26 }: { grade: MoveGrade; size?: number }) => {
  const { colors } = useAppTheme()

  const foreground = grade === 'unavailable' ? colors.onSurface : colors.onReviewGrade

  const symbol = gradeSymbols[grade] ?? '–'
  const icon = icons[grade]
  const iconSize = size * (grade === 'excellent' || grade === 'book' ? 0.6 : 0.75)

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: getReviewGradeColor(grade, colors),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {grade === 'book' ? (
        <FontAwesome6
          name='book-open'
          solid
          size={iconSize}
          color={foreground}
          style={{
            width: size,
            height: iconSize,
            lineHeight: iconSize,
            textAlign: 'center',
            includeFontPadding: false,
          }}
        />
      ) : icon ? (
        <MaterialCommunityIcons
          name={icon}
          size={iconSize}
          color={foreground}
          style={{
            width: iconSize,
            height: iconSize,
            lineHeight: iconSize,
            textAlign: 'center',
            includeFontPadding: false,
          }}
        />
      ) : (
        <Text
          variant='labelMedium'
          style={{
            color: foreground,
            width: size,
            textAlign: 'center',
            fontSize: size * 0.7,
            lineHeight: size,
            fontWeight: '800',
            letterSpacing:
              grade === 'brilliant'
                ? -size * 0.04
                : grade === 'inaccuracy'
                  ? -size * 0.05
                  : grade === 'blunder'
                    ? -size * 0.07
                    : 0,
            includeFontPadding: false,
            transform: [
              {
                translateX:
                  grade === 'brilliant'
                    ? -size * 0.02
                    : grade === 'inaccuracy' || grade === 'blunder'
                      ? -size * 0.04
                      : 0,
              },
            ],
          }}
        >
          {symbol}
        </Text>
      )}
    </View>
  )
}

export default ReviewGradeBadge
