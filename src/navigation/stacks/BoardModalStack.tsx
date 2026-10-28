import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack'

import BoardActionsButton from '@/components/boards/BoardActionsButton'
import IconButton from '@/components/common/IconButton'
import VectorIcon from '@/components/common/VectorIcon'
import useActiveBoard from '@/hooks/data/useActiveBoard'
import useStackOptions from '@/hooks/navigation/useStackOptions'
import ModalProviders from '@/navigation/ModalProviders'
import BoardScreen from '@/screens/BoardScreen'
import type { BoardModalStackParamList, RootStackParamList } from '@/types/navigation'

const Board = createNativeStackNavigator<BoardModalStackParamList>()

const BoardModalStack = ({
  navigation,
}: NativeStackScreenProps<RootStackParamList, 'AnalysisBoard'>) => {
  const board = useActiveBoard()
  const options = useStackOptions()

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
                style={{ margin: 0, width: 44, height: 44 }}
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
