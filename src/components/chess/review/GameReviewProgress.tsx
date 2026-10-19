import type { ReactNode } from 'react'
import { View } from 'react-native'
import { ProgressBar, Text } from 'react-native-paper'

import Button from '@/components/common/Button'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { ReviewDisplayProgress } from '@/types/games'

const GameReviewProgress = ({
  progress,
  notice,
}: {
  progress: ReviewDisplayProgress
  notice?: ReactNode
}) => {
  const { colors } = useAppTheme()

  return (
    <View style={{ gap: Dimens.margin.small, paddingVertical: Dimens.padding.small }}>
      <View style={{ height: 36 }}>
        <ProgressBar
          testID='review-progress-bar'
          progress={progress.ratio}
          color={colors.primaryContainer}
          style={{
            height: 36,
            borderRadius: Dimens.radius.small,
            backgroundColor: colors.surfaceInset,
          }}
        />

        <View
          pointerEvents='none'
          style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text
            testID='review-progress-percent'
            variant='titleMedium'
          >{`${Math.floor(progress.ratio * 100)}%`}</Text>
        </View>
      </View>

      {notice}

      {progress.cancel ? <Button onPress={progress.cancel}>Cancel</Button> : null}
    </View>
  )
}

export default GameReviewProgress
