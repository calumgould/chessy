import { View } from 'react-native'
import { Text } from 'react-native-paper'

import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

type Props = { title: string; description?: string }

const EmptyView = ({ title, description }: Props) => {
  const { colors } = useAppTheme()

  return (
    <View
      style={{
        padding: Dimens.padding.large,
        gap: Dimens.margin.small,
        alignItems: 'center',
      }}
    >
      <Text variant='titleLarge' style={{ color: colors.onSurface, textAlign: 'center' }}>
        {title}
      </Text>

      {description ? (
        <Text variant='bodyMedium' style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>
          {description}
        </Text>
      ) : null}
    </View>
  )
}

export default EmptyView
