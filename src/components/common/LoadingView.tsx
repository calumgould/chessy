import { View } from 'react-native'
import { ActivityIndicator } from 'react-native-paper'

import { Dimens } from '@/theme/dimens'

export const LoadingView = () => (
  <View style={{ padding: Dimens.spacing.large, alignItems: 'center' }}>
    <ActivityIndicator />
  </View>
)
