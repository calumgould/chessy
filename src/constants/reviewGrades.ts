import type { MoveGrade, ReviewedMove } from '@/types/games'

const gradeSymbols: Record<MoveGrade, ReviewedMove['symbol']> = {
  brilliant: '!!',
  great: '!',
  best: null,
  excellent: null,
  good: null,
  book: null,
  inaccuracy: '?!',
  mistake: '?',
  miss: '×',
  blunder: '??',
  unavailable: null,
}

export default gradeSymbols
