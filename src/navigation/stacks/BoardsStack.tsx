import { createNativeStackNavigator } from '@react-navigation/native-stack'

import { RenameBoardButton } from '@/components/boards/RenameBoardButton'
import { useActiveBoard } from '@/hooks/data/useActiveBoard'
import { useStackOptions } from '@/hooks/navigation/useStackOptions'
import { BoardScreen } from '@/screens/BoardScreen'
import { HistoryScreen } from '@/screens/HistoryScreen'
import { HomeScreen } from '@/screens/HomeScreen'
import type { BoardsStackParamList } from '@/types/navigation'

const Boards = createNativeStackNavigator<BoardsStackParamList>()

export const BoardsStack = () => {
  const board = useActiveBoard()

  return (
    <Boards.Navigator screenOptions={useStackOptions()}>
      <Boards.Screen name='BoardsList' component={HomeScreen} options={{ title: 'Boards' }} />

      <Boards.Screen
        name='AnalysisBoard'
        component={BoardScreen}
        options={{
          title: board.data?.name ?? 'Analysis',
          headerRight: () => <RenameBoardButton board={board} />,
        }}
      />

      <Boards.Screen
        name='MoveHistory'
        component={HistoryScreen}
        options={{ title: 'Move history' }}
      />
    </Boards.Navigator>
  )
}
