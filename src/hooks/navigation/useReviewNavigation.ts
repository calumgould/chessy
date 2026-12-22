import type { NativeBottomTabNavigationEventMap } from '@react-navigation/bottom-tabs/unstable'
import {
  type ScreenListeners,
  type TabNavigationState,
  useNavigation,
} from '@react-navigation/native'
import type { NativeStackNavigationProp } from '@react-navigation/native-stack'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { AppState } from 'react-native'

import type { HomeTabsParamList, RootStackParamList } from '@/types/navigation'

const useReviewNavigation = (canReview: (boardId: string) => boolean) => {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>()

  const reviewVisible = useRef(false)
  const afterAppear = useRef<string | null>(null)
  const eligible = useRef(canReview)

  useLayoutEffect(() => {
    eligible.current = canReview
  }, [canReview])

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state !== 'active') {
        afterAppear.current = null
      }
    })

    return () => {
      afterAppear.current = null
      subscription.remove()
    }
  }, [])

  const showDestination = (boardId: string) => {
    afterAppear.current = null

    if (AppState.currentState !== 'active' || !eligible.current(boardId)) {
      return
    }

    navigation.navigate('GameReview', { boardId, entryIntent: `${Date.now()}` })
  }

  const openReview = (boardId: string) => {
    if (AppState.currentState !== 'active' || !eligible.current(boardId)) {
      return
    }

    const state = navigation.getState()
    const tabs = state.routes.find((route) => route.name === 'HomeTabs')?.state
    const onReview =
      state.routes[state.index]?.name === 'HomeTabs' &&
      tabs?.routes[tabs.index ?? 0]?.name === 'Review'

    if (reviewVisible.current && onReview) {
      showDestination(boardId)

      return
    }

    afterAppear.current = boardId
    navigation.navigate('HomeTabs', {
      screen: 'Review',
      params: { screen: 'ReviewGames', pop: true },
    })
  }

  const reviewListeners: ScreenListeners<
    TabNavigationState<HomeTabsParamList>,
    NativeBottomTabNavigationEventMap
  > = {
    transitionStart: () => {
      reviewVisible.current = false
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
        tabs?.routes[tabs.index ?? 0]?.name !== 'Review'
      ) {
        return
      }

      reviewVisible.current = true

      if (afterAppear.current) {
        showDestination(afterAppear.current)
      }
    },
  }

  return { openReview, reviewListeners }
}

export default useReviewNavigation
