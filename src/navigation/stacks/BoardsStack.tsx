import { createNativeStackNavigator } from '@react-navigation/native-stack'

import useStackOptions from '@/hooks/navigation/useStackOptions'
import HistoryScreen from '@/screens/HistoryScreen'
import HomeScreen from '@/screens/HomeScreen'
import type { BoardsStackParamList } from '@/types/navigation'

const Boards = createNativeStackNavigator<BoardsStackParamList>()

const BoardsStack = () => (
  <Boards.Navigator screenOptions={useStackOptions()}>
    <Boards.Screen name='BoardsList' component={HomeScreen} options={{ title: 'Boards' }} />

    <Boards.Screen
      name='MoveHistory'
      component={HistoryScreen}
      options={{ title: 'Move history' }}
    />
  </Boards.Navigator>
)

export default BoardsStack
