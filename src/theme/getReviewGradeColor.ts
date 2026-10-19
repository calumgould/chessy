import type { MoveGrade } from '@/types/games'
import type { AppTheme } from '@/types/theme'

const getReviewGradeColor = (grade: MoveGrade, colors: AppTheme['colors']): string => {
  const gradeColors: Record<MoveGrade, string> = {
    brilliant: colors.reviewBrilliant,
    great: colors.reviewGreat,
    book: colors.reviewBook,
    best: colors.reviewBest,
    excellent: colors.reviewBest,
    good: colors.reviewGood,
    inaccuracy: colors.reviewInaccuracy,
    mistake: colors.reviewMistake,
    miss: colors.reviewMiss,
    blunder: colors.reviewBlunder,
    unavailable: colors.surfaceVariant,
  }

  return gradeColors[grade]
}

export default getReviewGradeColor
