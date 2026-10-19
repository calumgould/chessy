import { createNativeStackNavigator } from '@react-navigation/native-stack'

import useStackOptions from '@/hooks/navigation/useStackOptions'
import GameReviewScreen from '@/screens/GameReviewScreen'
import ReviewGamesScreen from '@/screens/ReviewGamesScreen'
import type { ReviewStackParamList } from '@/types/navigation'

const Review = createNativeStackNavigator<ReviewStackParamList>()

const ReviewStack = () => (
  <Review.Navigator screenOptions={useStackOptions()}>
    <Review.Screen name='ReviewGames' component={ReviewGamesScreen} options={{ title: 'Review' }} />

    <Review.Screen
      name='GameReview'
      component={GameReviewScreen}
      getId={({ params }) => params.boardId}
      options={{ title: 'Game review' }}
    />
  </Review.Navigator>
)

export default ReviewStack
