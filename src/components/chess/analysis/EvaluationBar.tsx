import { useLayoutEffect, useRef, useState } from 'react'
import { useWindowDimensions, View } from 'react-native'
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'

import { Text } from '@/components/ui'
import useAppTheme from '@/hooks/theme/useAppTheme'
import type { ReviewEvaluation } from '@/types/games'

import NumericEvaluation from './NumericEvaluation'

const EvaluationBar = ({
  evaluation,
  loading = false,
}: {
  evaluation: ReviewEvaluation
  loading?: boolean
}) => {
  const { colors } = useAppTheme()
  const { fontScale } = useWindowDimensions()

  const [previous, setPrevious] = useState(evaluation)

  if (
    !loading &&
    (previous.label !== evaluation.label ||
      previous.whiteShare !== evaluation.whiteShare ||
      previous.whiteCp !== evaluation.whiteCp)
  ) {
    setPrevious(evaluation)
  }

  const visual = loading ? previous : evaluation
  const share = useSharedValue(visual.whiteShare ?? 0.5)

  const previousShare = useRef(visual.whiteShare)

  useLayoutEffect(() => {
    share.value =
      visual.whiteShare !== null && previousShare.current !== null
        ? withTiming(visual.whiteShare, { duration: 300, reduceMotion: ReduceMotion.System })
        : (visual.whiteShare ?? 0.5)
    previousShare.current = visual.whiteShare
  }, [share, visual.whiteShare])

  const fillStyle = useAnimatedStyle(() => ({ transform: [{ scaleX: share.value }] }))

  const favorsWhite = visual.whiteShare !== null && visual.whiteShare >= 0.5
  const labelColor = favorsWhite
    ? colors.onWhiteWin
    : visual.whiteShare === null
      ? colors.onSurface
      : colors.onBlackWin

  return (
    <View testID='evaluation-bar' style={{ minHeight: 28, justifyContent: 'center' }}>
      <View
        style={{
          minHeight: 28 * fontScale,
          borderRadius: 4,
          borderWidth: 1,
          borderColor: colors.outline,
          overflow: 'hidden',
          justifyContent: 'center',
          backgroundColor: visual.whiteShare === null ? colors.surfaceInset : colors.blackWin,
        }}
      >
        <Animated.View
          testID='evaluation-fill'
          style={[
            {
              position: 'absolute',
              top: 0,
              bottom: 0,
              left: 0,
              right: 0,
              backgroundColor: colors.whiteWin,
              opacity: visual.whiteShare === null ? 0 : 1,
              transformOrigin: 'left',
            },
            fillStyle,
          ]}
        />

        <View
          style={{
            marginHorizontal: 8,
            paddingHorizontal: 4,
            paddingVertical: 2,
            alignSelf: favorsWhite ? 'flex-start' : 'flex-end',
            backgroundColor: favorsWhite
              ? colors.whiteWin
              : visual.whiteShare === null
                ? colors.surfaceInset
                : colors.blackWin,
          }}
        >
          {visual.whiteCp !== null ? (
            <NumericEvaluation whiteCp={visual.whiteCp} color={labelColor} />
          ) : (
            <Text variant='labelLarge' style={{ color: labelColor, textAlign: 'center' }}>
              {visual.label}
            </Text>
          )}
        </View>
      </View>
    </View>
  )
}

export default EvaluationBar
