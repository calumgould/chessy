import { View } from 'react-native'
import { Text } from 'react-native-paper'

import VectorIcon from '@/components/common/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { VectorIconName } from '@/types/icons'

type Props = {
  title: string
  count: number
  icon: VectorIconName
  testID?: string
}

const BoardListSectionHeader = ({ title, count, icon, testID }: Props) => {
  const { colors } = useAppTheme()

  return (
    <View
      testID={testID}
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Dimens.margin.small,
        paddingVertical: Dimens.padding.small,
      }}
    >
      <VectorIcon name={icon} color={colors.onSurfaceVariant} />

      <Text variant='titleMedium' style={{ flex: 1, fontWeight: '600' }}>
        {title}
      </Text>

      <Text
        variant='labelLarge'
        style={{
          color: colors.onPrimaryContainer,
          backgroundColor: colors.primaryContainer,
          borderRadius: Dimens.radius.small,
          paddingHorizontal: Dimens.padding.small,
          paddingVertical: Dimens.padding.small / 2,
          fontWeight: '600',
        }}
      >
        {count}
      </Text>
    </View>
  )
}

export default BoardListSectionHeader
