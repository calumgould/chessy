import { View } from 'react-native'
import { Text } from 'react-native-paper'

import StateIllustration, {
  type StateIllustrationKind,
} from '@/components/common/StateIllustration'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

type Props = {
  title: string
  description?: string
  illustration?: StateIllustrationKind
  compact?: boolean
}

const EmptyView = ({ title, description, illustration, compact = false }: Props) => {
  const { colors } = useAppTheme()

  return (
    <View
      style={{
        width: '100%',
        maxWidth: 400,
        alignSelf: 'center',
        padding: compact ? Dimens.padding.medium : Dimens.padding.large,
        paddingBottom: compact
          ? Dimens.padding.medium
          : Dimens.padding.large + Dimens.padding.extraLarge,
        gap: compact ? Dimens.margin.medium : Dimens.margin.large,
        alignItems: 'center',
      }}
    >
      {illustration ? <StateIllustration kind={illustration} compact={compact} /> : null}

      <View style={{ gap: Dimens.margin.small, alignSelf: 'stretch' }}>
        <Text variant='titleLarge' style={{ color: colors.onSurface, textAlign: 'center' }}>
          {title}
        </Text>

        {description ? (
          <Text
            variant='bodyMedium'
            style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}
          >
            {description}
          </Text>
        ) : null}
      </View>
    </View>
  )
}

export default EmptyView
