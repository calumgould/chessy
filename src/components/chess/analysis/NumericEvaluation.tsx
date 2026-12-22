import { useLayoutEffect, useState } from 'react'
import { TextInput, View } from 'react-native'
import Animated, {
  ReduceMotion,
  useAnimatedProps,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'

import { Text } from '@/components/ui'
import useAppTheme from '@/hooks/theme/useAppTheme'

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

export default NumericEvaluation
