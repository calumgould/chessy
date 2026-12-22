import { StyleSheet, View } from 'react-native'
import { Banner } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

type Props = {
  message: string
  onDismiss: () => void
}

const NotificationBanner = ({ message, onDismiss }: Props) => {
  const insets = useSafeAreaInsets()
  const { colors } = useAppTheme()

  return (
    <View
      pointerEvents='box-none'
      style={[
        StyleSheet.absoluteFill,
        {
          top: insets.top + Dimens.margin.small,
          left: insets.left + Dimens.margin.small,
          right: insets.right + Dimens.margin.small,
        },
      ]}
    >
      <Banner
        visible
        style={{
          backgroundColor: colors.surface,
          borderLeftWidth: 4,
          borderLeftColor: colors.error,
        }}
        actions={[{ label: 'Dismiss', onPress: onDismiss }]}
      >
        {message}
      </Banner>
    </View>
  )
}

export default NotificationBanner
