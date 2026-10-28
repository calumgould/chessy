import {
  createNativeStackNavigator,
  type NativeStackScreenProps,
} from '@react-navigation/native-stack'

import IconButton from '@/components/common/IconButton'
import VectorIcon from '@/components/common/VectorIcon'
import useStackOptions from '@/hooks/navigation/useStackOptions'
import ModalProviders from '@/navigation/ModalProviders'
import GameReviewScreen from '@/screens/GameReviewScreen'
import type { ReviewModalStackParamList, RootStackParamList } from '@/types/navigation'

const Review = createNativeStackNavigator<ReviewModalStackParamList>()

const GameReviewModalStack = ({
  navigation,
  route,
}: NativeStackScreenProps<RootStackParamList, 'GameReview'>) => (
  <ModalProviders>
    <Review.Navigator screenOptions={useStackOptions()}>
      <Review.Screen
        name='ReviewContent'
        options={{
          title: 'Game review',
          headerLeft: () => (
            <IconButton
              testID='close-review'
              icon={({ color, size }) => <VectorIcon name='close' color={color} size={size} />}
              style={{ margin: 0, width: 44, height: 44 }}
              onPress={() =>
                navigation.navigate(
                  'HomeTabs',
                  { screen: 'Review', params: { screen: 'ReviewGames', pop: true } },
                  { pop: true }
                )
              }
            />
          ),
        }}
      >
        {props => <GameReviewScreen {...props} route={{ ...props.route, params: route.params }} />}
      </Review.Screen>
    </Review.Navigator>
  </ModalProviders>
)

export default GameReviewModalStack
