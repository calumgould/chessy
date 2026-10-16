import { View } from 'react-native'
import { ActivityIndicator } from 'react-native-paper'

import { Dimens } from '@/theme/dimens'

export const LoadingView = ({ label = 'Loading' }: { label?: string }) => (
  <View style={{ padding: Dimens.spacing.large, alignItems: 'center' }}>
    <ActivityIndicator accessibilityLabel={label} />
  </View>
)
