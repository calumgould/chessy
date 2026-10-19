import type { NativeBottomTabNavigationEventMap } from '@react-navigation/bottom-tabs/unstable'
import {
  type NavigationContainerRef,
  type ScreenListeners,
  type TabNavigationState,
  useNavigation,
} from '@react-navigation/native'
import { useEffect, useLayoutEffect, useRef } from 'react'
import { AppState } from 'react-native'

import type { HomeTabsParamList } from '@/types/navigation'

const useReviewNavigation = (canReview: (boardId: string) => boolean) => {
  const navigation = useNavigation<NavigationContainerRef<HomeTabsParamList>>()

  const reviewVisible = useRef(false)
  const afterAppear = useRef<string | null>(null)
  const eligible = useRef(canReview)

  useLayoutEffect(() => {
    eligible.current = canReview
  }, [canReview])

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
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

    navigation.navigate('Review', {
      screen: 'GameReview',
      params: { boardId, entryIntent: `${Date.now()}` },
      initial: false,
    })
  }

  const openReview = (boardId: string) => {
    if (AppState.currentState !== 'active' || !eligible.current(boardId)) {
      return
    }

    const state = navigation.getRootState()
    const onReview = state?.routes[state.index]?.name === 'Review'

    if (reviewVisible.current && onReview) {
      showDestination(boardId)

      return
    }

    afterAppear.current = boardId
    navigation.navigate('Review')
  }

  const reviewListeners: ScreenListeners<
    TabNavigationState<HomeTabsParamList>,
    NativeBottomTabNavigationEventMap
  > = {
    transitionStart: () => {
      reviewVisible.current = false
    },
    blur: () => {
      reviewVisible.current = false
      afterAppear.current = null
    },
    transitionEnd: ({ data }) => {
      if (data.closing) {
        return
      }

      const state = navigation.getRootState()

      if (state?.routes[state.index]?.name !== 'Review') {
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
