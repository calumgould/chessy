import { View } from 'react-native'

import { Text, VectorIcon } from '@/components/ui'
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

      <Text variant='titleMedium' semibold style={{ flex: 1 }}>
        {title}
      </Text>

      <Text
        variant='labelLarge'
        semibold
        style={{
          color: colors.onPrimaryContainer,
          backgroundColor: colors.primaryContainer,
          borderRadius: Dimens.radius.small,
          paddingHorizontal: Dimens.padding.small,
          paddingVertical: Dimens.padding.small / 2,
        }}
      >
        {count}
      </Text>
    </View>
  )
}

export default BoardListSectionHeader
