import { createNativeStackNavigator } from '@react-navigation/native-stack'

import useStackOptions from '@/hooks/navigation/useStackOptions'
import SettingsScreen from '@/screens/SettingsScreen'
import type { SettingsStackParamList } from '@/types/navigation'

const Settings = createNativeStackNavigator<SettingsStackParamList>()

const SettingsStack = () => (
  <Settings.Navigator screenOptions={useStackOptions()}>
    <Settings.Screen
      name='Preferences'
      component={SettingsScreen}
      options={{ title: 'Settings' }}
    />
  </Settings.Navigator>
)

export default SettingsStack
