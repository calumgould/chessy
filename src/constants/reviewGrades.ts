import type { MoveGrade, ReviewedMove } from '@/types/games'

const gradeSymbols: Record<MoveGrade, ReviewedMove['symbol']> = {
  brilliant: '!!',
  great: '!',
  book: null,
  best: null,
  excellent: null,
  good: null,
  inaccuracy: '?!',
  mistake: '?',
  miss: '×',
  blunder: '??',
  unavailable: null,
}

export default gradeSymbols
