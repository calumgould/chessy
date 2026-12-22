import type { MoveFeedback } from '@/types/feedback'
import { createFeedbackGate } from '@/utils/chess/history/moveFeedback'

type Player = {
  pause: () => void
  play: () => void
  seekTo: (seconds: number) => Promise<void>
  remove: () => void
}

type FeedbackPorts = {
  isActive: () => boolean
  configureAudio: () => Promise<void>
  preload: (sound: MoveFeedback['sound']) => Promise<void>
  createPlayer: (sound: MoveFeedback['sound']) => Player
  haptic: (sound: MoveFeedback['sound']) => Promise<void>
}

const createMoveFeedback = (
  ports: FeedbackPorts,
  settings: { moveSounds: boolean; moveHaptics: boolean }
) => {
  let disposed = false
  let generation = 0

  const players = new Map<MoveFeedback['sound'], Player>()

  const allow = createFeedbackGate()

  const stop = () => {
    generation++

    for (const player of players.values()) {
      try {
        player.pause()
      } catch {
        // A sound failure must not interrupt the game.
      }
    }
  }

  const prepare = async () => {
    if (!settings.moveSounds) {
      return
    }

    try {
      await ports.configureAudio()

      if (disposed || !ports.isActive()) {
        return
      }

      await Promise.all(
        (['move', 'capture', 'navigation'] as const).map(async (sound) => {
          try {
            await ports.preload(sound)
          } catch {
            // Preloading is optional; ordinary player creation can still work.
          }

          try {
            // Creation consumes the iOS preload cache, even if this owner has ended.
            const player = ports.createPlayer(sound)

            if (disposed || !ports.isActive()) {
              player.remove()
            } else {
              players.set(sound, player)
            }
          } catch {
            // A failed sound must not prevent the other sounds or haptics.
          }
        })
      )
    } catch {
      stop()
    }
  }

  const emit = async (event: MoveFeedback) => {
    if (disposed || !ports.isActive() || !allow(event, Date.now())) {
      return
    }

    stop()

    const current = generation
    const player = players.get(event.sound)
    const play = async () => {
      if (!player) {
        return
      }

      try {
        await player.seekTo(0)

        if (!disposed && ports.isActive() && current === generation) {
          player.play()
        }
      } catch {
        // A sound failure must not interrupt the game.
      }
    }

    const haptic = async () => {
      if (!settings.moveHaptics || !event.haptic) {
        return
      }

      try {
        await ports.haptic(event.sound)
      } catch {
        // Not every device supports haptics.
      }
    }

    await Promise.all([play(), haptic()])
  }

  void prepare()

  return {
    emit,
    dispose: () => {
      disposed = true
      stop()

      for (const player of players.values()) {
        try {
          player.remove()
        } catch {
          // Clean up the remaining sounds even if this one fails.
        }
      }

      players.clear()
    },
  }
}

export default createMoveFeedback
