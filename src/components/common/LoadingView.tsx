import { View } from 'react-native'
import { ActivityIndicator } from 'react-native-paper'

import Dimens from '@/theme/dimens'

const LoadingView = () => (
  <View
    style={{
      padding: Dimens.padding.large,
      alignItems: 'center',
      gap: Dimens.margin.medium,
    }}
  >
    <ActivityIndicator />
  </View>
)

export default LoadingView
