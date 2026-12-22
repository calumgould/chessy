import { createNativeStackNavigator } from '@react-navigation/native-stack'

import useStackOptions from '@/hooks/navigation/useStackOptions'
import BoardModalStack from '@/navigation/stacks/BoardModalStack'
import GameReviewModalStack from '@/navigation/stacks/GameReviewModalStack'
import type { RootStackParamList } from '@/types/navigation'

import HomeTabs from './HomeTabs'

const Root = createNativeStackNavigator<RootStackParamList>()

const RootStack = ({ ready }: { ready: boolean }) => (
  <Root.Navigator screenOptions={{ ...useStackOptions(), headerShown: false }}>
    <Root.Screen name='HomeTabs'>{() => <HomeTabs ready={ready} />}</Root.Screen>

    <Root.Group screenOptions={{ presentation: 'fullScreenModal', gestureEnabled: false }}>
      <Root.Screen name='AnalysisBoard' component={BoardModalStack} />

      <Root.Screen
        name='GameReview'
        component={GameReviewModalStack}
        getId={({ params }) => params.boardId}
      />
    </Root.Group>
  </Root.Navigator>
)

export default RootStack
