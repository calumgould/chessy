import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable'
import { type NavigationContainerRef, useNavigation } from '@react-navigation/native'
import { useRef } from 'react'

import { AddSheet } from '@/components/boards/AddSheet'
import { ImportPgnSheet } from '@/components/boards/ImportPgnSheet'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { BoardsStack } from '@/navigation/stacks/BoardsStack'
import { ReviewStack } from '@/navigation/stacks/ReviewStack'
import { SettingsStack } from '@/navigation/stacks/SettingsStack'
import type { HomeTabsParamList } from '@/types/navigation'

const Tabs = createNativeBottomTabNavigator<HomeTabsParamList>()

const NewBoardAction = () => null

export const RootStack = () => {
  const { colors } = useAppTheme()

  const navigation = useNavigation<NavigationContainerRef<HomeTabsParamList>>()

  const sheet = useRef<BottomSheetModal>(null)
  const importSheet = useRef<BottomSheetModal>(null)
  const boardsVisible = useRef(false)
  const selected = useRef<'board' | 'import' | null>(null)
  const afterAppear = useRef<'board' | null>(null)

  const showDestination = () => {
    afterAppear.current = null
    navigation.navigate('Boards', { screen: 'AnalysisBoard', initial: false, pop: true })
  }

  const openBoard = () => {
    const state = navigation.getRootState()
    const onBoards = state?.routes[state.index]?.name === 'Boards'

    if (boardsVisible.current && onBoards) {
      showDestination()

      return
    }

    // Change the native stack only after its tab has appeared.
    afterAppear.current = 'board'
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
              afterAppear.current = null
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

              if (afterAppear.current) {
                showDestination()
              }
            },
          }}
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
          listeners={{ tabPress: () => sheet.current?.present() }}
        />
      </Tabs.Navigator>

      <AddSheet
        ref={sheet}
        onSelected={destination => {
          selected.current = destination
          sheet.current?.dismiss()
        }}
        onDismiss={() => {
          const destination = selected.current

          selected.current = null

          if (destination === 'import') {
            importSheet.current?.present()
          } else if (destination === 'board') {
            openBoard()
          }
        }}
      />

      <ImportPgnSheet
        ref={importSheet}
        onClose={() => importSheet.current?.dismiss()}
        onImported={openBoard}
      />
    </>
  )
}
