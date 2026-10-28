import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable'
import { createNativeStackNavigator } from '@react-navigation/native-stack'

import AddSheet from '@/components/modals/AddSheet'
import ImportPgnSheet from '@/components/modals/ImportPgnSheet'
import ReviewGamePickerModal from '@/components/modals/ReviewGamePickerModal'
import useReviewGames from '@/hooks/data/useReviewGames'
import useBoardNavigation from '@/hooks/navigation/useBoardNavigation'
import useReviewNavigation from '@/hooks/navigation/useReviewNavigation'
import useStackOptions from '@/hooks/navigation/useStackOptions'
import useAddBoardFlow from '@/hooks/sharing/useAddBoardFlow'
import useAppTheme from '@/hooks/theme/useAppTheme'
import BoardModalStack from '@/navigation/stacks/BoardModalStack'
import BoardsStack from '@/navigation/stacks/BoardsStack'
import GameReviewModalStack from '@/navigation/stacks/GameReviewModalStack'
import ReviewStack from '@/navigation/stacks/ReviewStack'
import SettingsStack from '@/navigation/stacks/SettingsStack'
import type { HomeTabsParamList, RootStackParamList } from '@/types/navigation'
import { isGameCompleted } from '@/utils/chess/board/status'

const Root = createNativeStackNavigator<RootStackParamList>()
const Tabs = createNativeBottomTabNavigator<HomeTabsParamList>()

const NewBoardAction = () => null

const HomeTabs = ({ ready }: { ready: boolean }) => {
  const { colors } = useAppTheme()

  const games = useReviewGames()
  const eligible =
    games.status === 'ready'
      ? games.data.filter(game => isGameCompleted(game) && !game.hasReview)
      : []

  const { openBoard, boardsListeners } = useBoardNavigation()
  const { openReview, reviewListeners } = useReviewNavigation(
    boardId => ready && games.status === 'ready' && eligible.some(game => game.id === boardId)
  )
  const { openAdd, addSheetProps, importSheetProps, reviewSheetProps } = useAddBoardFlow({
    ready,
    openBoard,
    openReview,
    reviewGames: eligible,
    reviewsReady: games.status === 'ready',
    retryReviews: games.status === 'error' ? games.retry : undefined,
  })

  return (
    <>
      <Tabs.Navigator
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.onSurfaceVariant,
        }}
      >
        <Tabs.Screen
          name='Boards'
          component={BoardsStack}
          options={{ tabBarIcon: { type: 'sfSymbol', name: 'square.grid.2x2' } }}
          listeners={boardsListeners}
        />

        <Tabs.Screen
          name='Review'
          component={ReviewStack}
          options={{ tabBarIcon: { type: 'sfSymbol', name: 'magnifyingglass' } }}
          listeners={reviewListeners}
        />

        <Tabs.Screen
          name='Settings'
          component={SettingsStack}
          options={{ tabBarIcon: { type: 'sfSymbol', name: 'gearshape' } }}
        />

        <Tabs.Screen
          name='NewBoard'
          component={NewBoardAction}
          options={{
            title: 'New board',
            tabBarLabel: '',
            tabBarIcon: { type: 'sfSymbol', name: 'plus' },
            tabBarInactiveTintColor: colors.primary,
            tabBarRole: 'prominent',
            tabBarSelectionEnabled: false,
          }}
          listeners={{ tabPress: openAdd }}
        />
      </Tabs.Navigator>

      <AddSheet {...addSheetProps} />

      <ImportPgnSheet {...importSheetProps} />

      <ReviewGamePickerModal {...reviewSheetProps} />
    </>
  )
}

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
