import { View } from 'react-native'

import ReviewGradeBadge from '@/components/chess/review/ReviewGradeBadge'
import type { BoardOrientation } from '@/types/boards'
import type { MoveGrade } from '@/types/games'
import { squarePlacement } from '@/utils/chess/review/reviewPresentation'

const MoveGradeOverlay = ({
  move,
  grade,
  orientation,
  boardSize,
  testID,
}: {
  move: string
  grade: MoveGrade
  orientation: BoardOrientation
  boardSize: number
  testID?: string
}) => {
  if (boardSize <= 0) {
    return null
  }

  const size = Math.min(26, boardSize / 16)

  return (
    <View
      testID={testID}
      pointerEvents='none'
      style={{
        position: 'absolute',
        ...squarePlacement(move.slice(2, 4), orientation),
        width: '12.5%',
        height: '12.5%',
        alignItems: 'flex-end',
        transform: [{ translateX: size / 2 }, { translateY: -size / 2 }],
      }}
    >
      <ReviewGradeBadge grade={grade} size={size} />
    </View>
  )
}

export default MoveGradeOverlay
