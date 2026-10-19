import type { BoardOrientation } from '@/types/boards'

export const clampPly = (ply: number, lastPly: number): number =>
  Math.max(0, Math.min(lastPly, ply))

export const getMoveSide = (ply: number): BoardOrientation | null =>
  ply === 0 ? null : ply % 2 === 1 ? 'white' : 'black'

export const getSideToMove = (ply: number): BoardOrientation => (ply % 2 ? 'black' : 'white')
