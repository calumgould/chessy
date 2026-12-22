import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack'

import BoardActionsButton from '@/components/boards/BoardActionsButton'
import { IconButton, VectorIcon } from '@/components/ui'
import useActiveBoard from '@/hooks/data/useActiveBoard'
import useStackOptions from '@/hooks/navigation/useStackOptions'
import ModalProviders from '@/navigation/ModalProviders'
import BoardScreen from '@/screens/BoardScreen'
import type { BoardModalStackParamList, RootStackParamList } from '@/types/navigation'

const Board = createNativeStackNavigator<BoardModalStackParamList>()

const BoardModalStack = ({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'AnalysisBoard'>) => {
  const options = useStackOptions()

  const board = useActiveBoard()

  return (
    <ModalProviders>
      <Board.Navigator screenOptions={options}>
        <Board.Screen
          name='BoardContent'
          component={BoardScreen}
          options={{
            title: board.data?.name ?? 'Analysis',
            headerLeft: () => (
              <IconButton
                testID='close-board'
                icon={({ color, size }) => <VectorIcon name='close' color={color} size={size} />}
                variant='compact'
                onPress={() =>
                  navigation.navigate(
                    'HomeTabs',
                    { screen: 'Boards', params: { screen: 'BoardsList', pop: true } },
                    { pop: true }
                  )
                }
              />
            ),
            headerRight: () => <BoardActionsButton board={board} />,
          }}
        />
      </Board.Navigator>
    </ModalProviders>
  )
}

export default BoardModalStack
