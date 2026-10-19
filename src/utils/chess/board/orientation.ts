import type { Color } from 'chess.js'

import type { BoardOrientation } from '@/types/boards'

export const getOppositeOrientation = (orientation: BoardOrientation): BoardOrientation =>
  orientation === 'white' ? 'black' : 'white'

export const colorToOrientation = (color: Color): BoardOrientation =>
  color === 'w' ? 'white' : 'black'

export const orientationToColor = (orientation: BoardOrientation): Color =>
  orientation === 'white' ? 'w' : 'b'
