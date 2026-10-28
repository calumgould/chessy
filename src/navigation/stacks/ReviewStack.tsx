import { createNativeStackNavigator } from '@react-navigation/native-stack'

import useStackOptions from '@/hooks/navigation/useStackOptions'
import ReviewGamesScreen from '@/screens/ReviewGamesScreen'
import type { ReviewStackParamList } from '@/types/navigation'

const Review = createNativeStackNavigator<ReviewStackParamList>()

const ReviewStack = () => (
  <Review.Navigator screenOptions={useStackOptions()}>
    <Review.Screen name='ReviewGames' component={ReviewGamesScreen} options={{ title: 'Review' }} />
  </Review.Navigator>
)

export default ReviewStack
