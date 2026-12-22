import type { NativeBottomTabNavigationEventMap } from '@react-navigation/bottom-tabs/unstable'
import {
  type ScreenListeners,
  type TabNavigationState,
  useNavigation,
} from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useRef } from 'react'

import type { HomeTabsParamList, RootStackParamList } from '@/types/navigation'

const useBoardNavigation = () => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()

  const boardsVisible = useRef(false)
  const afterAppear = useRef<'board' | null>(null)

  const showDestination = () => {
    afterAppear.current = null
    navigation.navigate('AnalysisBoard')
  }

  const openBoard = () => {
    const state = navigation.getState()
    const tabs = state.routes.find((route) => route.name === 'HomeTabs')?.state
    const onBoards =
      state.routes[state.index]?.name === 'HomeTabs' &&
      tabs?.routes[tabs.index ?? 0]?.name === 'Boards'

    if (boardsVisible.current && onBoards) {
      showDestination()

      return
    }

    afterAppear.current = 'board'
    navigation.navigate('HomeTabs', {
      screen: 'Boards',
      params: { screen: 'BoardsList', pop: true },
    })
  }

  const boardsListeners: ScreenListeners<
    TabNavigationState<HomeTabsParamList>,
    NativeBottomTabNavigationEventMap
  > = {
    transitionStart: () => {
      boardsVisible.current = false
    },
    blur: () => {
      afterAppear.current = null
    },
    transitionEnd: ({ data }) => {
      if (data.closing) {
        return
      }

      const state = navigation.getState()
      const tabs = state.routes.find((route) => route.name === 'HomeTabs')?.state

      if (
        state.routes[state.index]?.name !== 'HomeTabs' ||
        tabs?.routes[tabs.index ?? 0]?.name !== 'Boards'
      ) {
        return
      }

      boardsVisible.current = true

      if (afterAppear.current) {
        showDestination()
      }
    },
  }

  return { openBoard, boardsListeners }
}

export default useBoardNavigation
