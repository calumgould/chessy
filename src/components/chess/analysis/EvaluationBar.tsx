import { useLayoutEffect, useRef, useState } from 'react'
import { TextInput, useWindowDimensions, View } from 'react-native'
import { Text } from 'react-native-paper'
import Animated, {
  ReduceMotion,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'

import useAppTheme from '@/hooks/theme/useAppTheme'
import type { ReviewEvaluation } from '@/types/games'

const AnimatedTextInput = Animated.createAnimatedComponent(TextInput)

const NumericEvaluation = ({ whiteCp, color }: { whiteCp: number; color: string }) => {
  const { fonts } = useAppTheme()
  const cp = useSharedValue(whiteCp)

  const [widestCp, setWidestCp] = useState(Math.abs(whiteCp))

  if (Math.abs(whiteCp) > widestCp) {
    setWidestCp(Math.abs(whiteCp))
  }

  useLayoutEffect(() => {
    cp.value = withTiming(whiteCp, { duration: 300, reduceMotion: ReduceMotion.System })
  }, [cp, whiteCp])

  const animatedProps = useAnimatedProps(() => {
    const rounded = Math.round(cp.value)
    const text = `${rounded > 0 ? '+' : ''}${(rounded / 100).toFixed(2)}`

    return { text, defaultValue: text }
  })

  return (
    <View>
      {/* Reserve both signs and the widest value, including interrupted counting animations. */}
      <Text
        variant='labelLarge'
        accessible={false}
        style={{ opacity: 0, fontVariant: ['tabular-nums'] }}
      >
        {`+-${(Math.round(widestCp) / 100).toFixed(2)}`}
      </Text>

      <AnimatedTextInput
        testID='evaluation-counter'
        editable={false}
        animatedProps={animatedProps}
        style={{
          ...fonts.labelLarge,
          lineHeight: undefined,
          position: 'absolute',
          width: '100%',
          height: '100%',
          color,
          padding: 0,
          fontVariant: ['tabular-nums'],
          textAlign: 'center',
        }}
      />
    </View>
  )
}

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
    ? '#000000'
    : visual.whiteShare === null
      ? colors.onSurface
      : '#FFFFFF'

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
              backgroundColor: '#FFFFFF',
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
              ? '#FFFFFF'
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
