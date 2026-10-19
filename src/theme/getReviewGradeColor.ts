import type { MoveGrade } from '@/types/games'
import type { AppTheme } from '@/types/theme'

const getReviewGradeColor = (grade: MoveGrade, colors: AppTheme['colors']): string => {
  const gradeColors: Record<MoveGrade, string> = {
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

  return gradeColors[grade]
}

export default getReviewGradeColor
