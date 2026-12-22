import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable'

import AddSheet from '@/components/modals/AddSheet'
import ImportPgnSheet from '@/components/modals/ImportPgnSheet'
import ReviewGamePickerModal from '@/components/modals/ReviewGamePickerModal'
import useReviewGames from '@/hooks/data/useReviewGames'
import useBoardNavigation from '@/hooks/navigation/useBoardNavigation'
import useReviewNavigation from '@/hooks/navigation/useReviewNavigation'
import useAddBoardFlow from '@/hooks/sharing/useAddBoardFlow'
import useAppTheme from '@/hooks/theme/useAppTheme'
import BoardsStack from '@/navigation/stacks/BoardsStack'
import ReviewStack from '@/navigation/stacks/ReviewStack'
import SettingsStack from '@/navigation/stacks/SettingsStack'
import type { HomeTabsParamList } from '@/types/navigation'
import { isGameCompleted } from '@/utils/chess/board/status'

import NewBoardAction from './NewBoardAction'

const Tabs = createNativeBottomTabNavigator<HomeTabsParamList>()

const HomeTabs = ({ ready }: { ready: boolean }) => {
  const { openBoard, boardsListeners } = useBoardNavigation()

  const { colors } = useAppTheme()

  const games = useReviewGames()

  const eligible =
    games.status === 'ready'
      ? games.data.filter((game) => isGameCompleted(game) && !game.hasReview)
      : []

  const { openReview, reviewListeners } = useReviewNavigation(
    (boardId) => ready && games.status === 'ready' && eligible.some((game) => game.id === boardId)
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

export default HomeTabs
