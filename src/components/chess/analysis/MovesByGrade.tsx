import { useState } from 'react'
import { View } from 'react-native'

import type { Explanation, SuggestionActions } from '@/components/chess/analysis/types/suggestions'
import { Button } from '@/components/ui'
import Dimens from '@/theme/dimens'

import SuggestionCard from './SuggestionCard'

const MovesByGrade = ({
  moves,
  position,
  onPlayMove,
}: SuggestionActions & {
  moves: Explanation['gradedMoves']
}) => {
  const [expanded, setExpanded] = useState(false)

  return (
    <View style={{ gap: Dimens.margin.small }}>
      <Button
        onPress={() => setExpanded((value) => !value)}
        icon={expanded ? 'chevron-up' : 'chevron-down'}
      >
        Moves by grade
      </Button>

      {expanded ? (
        <>
          {moves.map((line, index) => (
            <SuggestionCard
              key={line.grade}
              line={line}
              grade={line.grade}
              lossCp={line.lossCp}
              index={index}
              position={position}
              onPlayMove={onPlayMove}
            />
          ))}
        </>
      ) : null}
    </View>
  )
}

export default MovesByGrade
