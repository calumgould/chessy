import { View } from 'react-native'
import { ActivityIndicator, Text } from 'react-native-paper'

import StateIllustration, {
  type StateIllustrationKind,
} from '@/components/common/StateIllustration'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

type Props = {
  title?: string
  description?: string
  illustration?: StateIllustrationKind
}

const LoadingView = ({ title, description, illustration }: Props) => {
  const { colors } = useAppTheme()

  return (
    <View
      style={[
        {
          padding: Dimens.padding.large,
          alignItems: 'center',
          gap: Dimens.margin.medium,
        },
        illustration && {
          width: '100%',
          maxWidth: Dimens.contentWidth,
          alignSelf: 'center',
        },
      ]}
    >
      {illustration ? <StateIllustration kind={illustration} /> : <ActivityIndicator />}

      {illustration ? <ActivityIndicator size='small' /> : null}

      {title || description ? (
        <View style={{ alignSelf: 'stretch', gap: Dimens.margin.small }}>
          {title ? (
            <Text variant='titleLarge' style={{ color: colors.onSurface, textAlign: 'center' }}>
              {title}
            </Text>
          ) : null}

          {description ? (
            <Text
              variant='bodyMedium'
              style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}
            >
              {description}
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  )
}

export default LoadingView
