import type { NativeBottomTabNavigationEventMap } from '@react-navigation/bottom-tabs/unstable'
import {
  type NavigationContainerRef,
  type ScreenListeners,
  type TabNavigationState,
  useNavigation,
} from '@react-navigation/native'
import { useRef } from 'react'

import type { HomeTabsParamList } from '@/types/navigation'

const useBoardNavigation = () => {
  const navigation = useNavigation<NavigationContainerRef<HomeTabsParamList>>()

  const boardsVisible = useRef(false)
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

    // Wait for the Boards tab to appear before opening the board.
    afterAppear.current = 'board'
    navigation.navigate('Boards')
  }

  const boardsListeners: ScreenListeners<
    TabNavigationState<HomeTabsParamList>,
    NativeBottomTabNavigationEventMap
  > = {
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
  }

  return { openBoard, boardsListeners }
}

export default useBoardNavigation
