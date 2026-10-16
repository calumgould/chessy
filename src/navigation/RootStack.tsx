import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable'
import { type NavigationContainerRef, useNavigation } from '@react-navigation/native'
import { useRef, useState } from 'react'

import { CreateBoardDialog } from '@/components/boards/CreateBoardDialog'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { BoardsStack } from '@/navigation/stacks/BoardsStack'
import { SettingsStack } from '@/navigation/stacks/SettingsStack'
import type { HomeTabsParamList } from '@/types/navigation'

const Tabs = createNativeBottomTabNavigator<HomeTabsParamList>()

const NewBoardAction = () => null

export const RootStack = () => {
  const { colors } = useAppTheme()

  const navigation = useNavigation<NavigationContainerRef<HomeTabsParamList>>()

  const [creating, setCreating] = useState(false)

  const boardsVisible = useRef(false)
  const openBoardAfterAppear = useRef(false)

  const openCreateDialog = () => {
    openBoardAfterAppear.current = false
    setCreating(true)
  }

  const closeCreateDialog = () => {
    openBoardAfterAppear.current = false
    setCreating(false)
  }

  const showCreatedBoard = () => {
    openBoardAfterAppear.current = false
    navigation.navigate('Boards', { screen: 'AnalysisBoard', initial: false, pop: true })
  }

  const openCreatedBoard = () => {
    openBoardAfterAppear.current = false
    setCreating(false)

    const state = navigation.getRootState()
    const onBoards = state?.routes[state.index]?.name === 'Boards'

    if (boardsVisible.current && onBoards) {
      showCreatedBoard()

      return
    }

    // Change the native stack only after its tab has appeared.
    openBoardAfterAppear.current = true
    navigation.navigate('Boards')
  }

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
          listeners={{
            transitionStart: () => {
              boardsVisible.current = false
            },
            blur: () => {
              boardsVisible.current = false
              openBoardAfterAppear.current = false
            },
            transitionEnd: ({ data }) => {
              if (data.closing) {
                return
              }

              const state = navigation.getRootState()

              if (state?.routes[state.index]?.name !== 'Boards') {
                return
              }

              boardsVisible.current = true

              if (openBoardAfterAppear.current) {
                showCreatedBoard()
              }
            },
          }}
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
          listeners={{ tabPress: openCreateDialog }}
        />
      </Tabs.Navigator>

      {creating && <CreateBoardDialog onDismiss={closeCreateDialog} onCreated={openCreatedBoard} />}
    </>
  )
}
