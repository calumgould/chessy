import { getMoveSide } from '@/utils/chess/history/ply'

export const getMoveNumber = (ply: number): number => Math.ceil(ply / 2)

export const formatMoveLabel = (
  ply: number,
  san: string,
  { numberBlackMoves = false }: { numberBlackMoves?: boolean } = {}
): string => {
  const isWhiteMove = getMoveSide(ply) === 'white'

  if (ply === 0 || (!isWhiteMove && !numberBlackMoves)) {
    return san
  }

  const moveNumber = getMoveNumber(ply)
  const separator = isWhiteMove ? '.' : '…'

  return `${moveNumber}${separator} ${san}`
}
