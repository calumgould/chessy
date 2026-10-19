import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable'

import AddSheet from '@/components/modals/AddSheet'
import ImportPgnSheet from '@/components/modals/ImportPgnSheet'
import useBoardNavigation from '@/hooks/navigation/useBoardNavigation'
import useAddBoardFlow from '@/hooks/sharing/useAddBoardFlow'
import useAppTheme from '@/hooks/theme/useAppTheme'
import BoardsStack from '@/navigation/stacks/BoardsStack'
import ReviewStack from '@/navigation/stacks/ReviewStack'
import SettingsStack from '@/navigation/stacks/SettingsStack'
import type { HomeTabsParamList } from '@/types/navigation'
import type { SharedPgnDraft } from '@/types/sharing'

const Tabs = createNativeBottomTabNavigator<HomeTabsParamList>()

const NewBoardAction = () => null

const RootStack = ({
  ready,
  incoming,
  onShareDismissed,
}: {
  ready: boolean
  incoming: SharedPgnDraft | null
  onShareDismissed: (id: string) => void
}) => {
  const { colors } = useAppTheme()

  const { openBoard, boardsListeners } = useBoardNavigation()
  const { openAdd, addSheetProps, importSheetProps } = useAddBoardFlow({
    ready,
    incoming,
    onShareDismissed,
    openBoard,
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
          options={{ tabBarIcon: { type: 'sfSymbol', name: 'checkmark.seal' } }}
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
    </>
  )
}

export default RootStack
