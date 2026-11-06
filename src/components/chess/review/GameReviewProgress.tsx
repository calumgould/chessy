import { useState } from 'react'
import { View } from 'react-native'
import { ProgressBar } from 'react-native-paper'

import SourceBoard from '@/components/chess/board/SourceBoard'
import useMoveFeedback from '@/hooks/chess/useMoveFeedback'
import useReviewProgressFeedback from '@/hooks/chess/useReviewProgressFeedback'
import Dimens from '@/theme/dimens'
import type { BoardOrientation } from '@/types/boards'
import type { SourceFrame } from '@/types/games'
import type { Preferences } from '@/types/settings'
import { createSourceFrameBuilder } from '@/utils/chess/review/reviewPresentation'

const GameReviewProgress = ({
  boardId,
  moves,
  frames,
  ply = 0,
  ratio,
  orientation = 'white',
  settings,
}: {
  boardId: string
  moves: readonly string[]
  frames?: SourceFrame[] | null
  ply?: number
  ratio?: number
  orientation?: BoardOrientation
  settings?: Preferences
}) => {
  const [initialFrame] = useState(() => createSourceFrameBuilder()(null))
  const source = JSON.stringify([boardId, moves, Boolean(frames)])
  const visiblePly = Math.max(0, Math.min(ply, (frames?.length ?? 1) - 1))
  const frame = frames?.[visiblePly] ?? initialFrame
  const playFeedback = useMoveFeedback(source, settings)
  useReviewProgressFeedback(source, moves, visiblePly, frame.san, playFeedback)

  const progress = ratio === undefined ? undefined : Math.max(0, Math.min(1, ratio))

  return (
    <View
      style={{
        flex: 1,
        justifyContent: 'center',
        width: '100%',
        maxWidth: Dimens.contentWidth,
        alignSelf: 'center',
        padding: Dimens.padding.small,
        gap: Dimens.margin.medium,
      }}
    >
      <View style={{ width: '100%', aspectRatio: 1, flexShrink: 1 }}>
        <SourceBoard boardId={`loading-${boardId}`} frame={frame} orientation={orientation} />
      </View>

      <ProgressBar
        testID='review-loading-bar'
        {...(progress === undefined ? { indeterminate: true } : { progress })}
      />
    </View>
  )
}

export default GameReviewProgress
