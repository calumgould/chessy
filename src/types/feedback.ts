export type MoveFeedback = { sound: 'move' | 'capture' | 'navigation'; haptic: boolean }

export type OnMoveFeedback = (event: MoveFeedback) => void
