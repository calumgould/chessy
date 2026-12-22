import { useIsFocused } from '@react-navigation/native'
import { createAudioPlayer, preload, setAudioModeAsync } from 'expo-audio'
import { impactAsync, ImpactFeedbackStyle } from 'expo-haptics'
import { useCallback, useLayoutEffect, useRef } from 'react'
import { AppState } from 'react-native'

import createMoveFeedback from '@/services/moveFeedback'
import type { OnMoveFeedback } from '@/types/feedback'
import type { Preferences } from '@/types/settings'

const sounds = {
  move: require('../../../assets/sounds/move.wav'),
  capture: require('../../../assets/sounds/capture.wav'),
  navigation: require('../../../assets/sounds/navigation.wav'),
}

const useMoveFeedback = (
  source: string,
  settings: Preferences | undefined,
  blocked = false
): OnMoveFeedback => {
  const focused = useIsFocused()

  const session = useRef<ReturnType<typeof createMoveFeedback> | null>(null)
  const owner = useRef({ source, focused, blocked, settings })

  useLayoutEffect(() => {
    owner.current = { source, focused, blocked, settings }
  })

  useLayoutEffect(() => {
    let current: ReturnType<typeof createMoveFeedback> | null = null

    const release = () => {
      current?.dispose()

      if (session.current === current) {
        session.current = null
      }

      current = null
    }

    const start = () => {
      release()

      if (!focused || blocked || !settings || AppState.currentState !== 'active') {
        return
      }

      current = createMoveFeedback(
        {
          isActive: () =>
            owner.current.source === source &&
            owner.current.settings === settings &&
            owner.current.focused &&
            !owner.current.blocked &&
            AppState.currentState === 'active',
          configureAudio: async () => {
            await setAudioModeAsync({
              playsInSilentMode: true,
              interruptionMode: 'mixWithOthers',
              allowsRecording: false,
              shouldPlayInBackground: false,
            })
          },
          preload: (sound) => preload(sounds[sound]),
          createPlayer: (sound) => createAudioPlayer(sounds[sound]),
          haptic: async (sound) => {
            await impactAsync(
              sound === 'capture' ? ImpactFeedbackStyle.Heavy : ImpactFeedbackStyle.Medium
            )
          },
        },
        settings
      )

      session.current = current
    }

    start()

    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        start()
      } else {
        release()
      }
    })

    return () => {
      subscription.remove()
      release()
    }
  }, [source, focused, blocked, settings])

  return useCallback(
    (event) => {
      const latest = owner.current

      if (
        latest.source !== source ||
        !latest.focused ||
        latest.blocked ||
        latest.settings !== settings ||
        AppState.currentState !== 'active'
      ) {
        return
      }

      void session.current?.emit(event)
    },
    [source, settings]
  )
}

export default useMoveFeedback
