import { getMoveSide } from '@/utils/chess/history/ply'

const pieceSymbols: Record<string, { white: string; black: string }> = {
  K: { white: '♚', black: '♔' },
  Q: { white: '♛', black: '♕' },
  R: { white: '♜', black: '♖' },
  B: { white: '♝', black: '♗' },
  N: { white: '♞', black: '♘' },
  P: { white: '♟\uFE0E', black: '♙\uFE0E' },
}

const formatFigurineSan = (ply: number, san: string): string => {
  const side = getMoveSide(ply)

  if (!side) return san

  const mover = san.startsWith('O-O') ? 'K' : /^[KQRBN]/.test(san) ? san[0] : 'P'
  const notation = san.replace(/[KQRBN]/g, piece => pieceSymbols[piece][side])

  return mover === 'P' || san.startsWith('O-O') ? pieceSymbols[mover][side] + notation : notation
}

export default formatFigurineSan
