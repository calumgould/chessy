import { createNativeStackNavigator } from '@react-navigation/native-stack'

import useStackOptions from '@/hooks/navigation/useStackOptions'
import CreditsScreen from '@/screens/CreditsScreen'
import LicenceScreen from '@/screens/LicenceScreen'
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

    <Settings.Screen name='Credits' component={CreditsScreen} options={{ title: 'About' }} />

    <Settings.Screen name='Licence' component={LicenceScreen} options={{ title: 'Licence' }} />
  </Settings.Navigator>
)

export default SettingsStack
