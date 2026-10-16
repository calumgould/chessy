import { Chess, type Move } from 'chess.js'

import type { AnalysisResult, EngineScore } from '@/types/analysis'
import type { BoardRecord } from '@/types/boards'

import { playUci, positionKey, replayMoves, visibleMoves } from './position'

const pieceNames = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }

const moveFacts = (move: Move): string[] => {
  const facts: string[] = []

  if (move.captured) {
    facts.push(`Captures a ${pieceNames[move.captured]}${move.isEnPassant() ? ' en passant' : ''}.`)
  }

  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    facts.push(`Castles ${move.isKingsideCastle() ? 'kingside' : 'queenside'}.`)
  }

  if (move.promotion) {
    facts.push(`Promotes to a ${pieceNames[move.promotion]}.`)
  }

  if (move.san.endsWith('#')) {
    facts.push('Gives checkmate.')
  } else if (move.san.endsWith('+')) {
    facts.push('Gives check.')
  }

  if (['d4', 'e4', 'd5', 'e5'].includes(move.to)) {
    facts.push(`Places a ${pieceNames[move.piece]} on the central square ${move.to}.`)
  }

  if (
    (move.piece === 'n' || move.piece === 'b') &&
    move.from[1] === (move.color === 'w' ? '1' : '8') &&
    move.to[1] !== move.from[1]
  ) {
    facts.push(`Develops the ${pieceNames[move.piece]} from the back rank.`)
  }

  const after = new Chess(move.after)

  const centralControl = (['d4', 'e4', 'd5', 'e5'] as const).filter(square =>
    after.attackers(square, move.color).includes(move.to)
  )

  if (centralControl.length) {
    facts.push(
      `The ${pieceNames[move.promotion ?? move.piece]} now controls ${centralControl.join(' and ')}.`
    )
  }

  return facts
}

export const describeScore = (score: EngineScore, turn: 'white' | 'black'): string => {
  const value = score.unit === 'cp' ? score.value / 100 : score.value

  const signed = `${value > 0 ? '+' : ''}${score.unit === 'cp' ? value.toFixed(2) : value}`

  const bound = score.bound === 'exact' ? '' : ` (${score.bound} bound)`

  return `${turn === 'white' ? 'White' : 'Black'} to move: ${score.unit === 'mate' ? `mate ${signed}` : `${signed} pawns (engine evaluation, not material)`}${bound}`
}

export const explainAnalysis = (
  board: BoardRecord,
  analysis: AnalysisResult,
  expected: { requestId: string }
) => {
  if (
    analysis.boardId !== board.id ||
    analysis.positionKey !== positionKey(board) ||
    analysis.requestId !== expected.requestId
  ) {
    return null
  }

  const rootMoves = visibleMoves(board)

  const root = replayMoves(rootMoves)

  if (root.moves().length === 0) {
    return null
  }

  try {
    const ranked = [...analysis.lines].sort((a, b) => a.rank - b.rank)

    if (
      ranked.length === 0 ||
      ranked.length > 3 ||
      ranked.some((line, index) => line.rank !== index + 1) ||
      new Set(ranked.map(line => line.pv[0])).size !== ranked.length
    ) {
      return null
    }

    const top = ranked[0]

    if (!top || (analysis.complete && analysis.bestMove !== top.pv[0])) {
      return null
    }

    const lines = ranked.map(line => {
      if (
        line.pv.length === 0 ||
        !Number.isInteger(line.depth) ||
        line.depth < 0 ||
        !['cp', 'mate'].includes(line.score.unit) ||
        !Number.isFinite(line.score.value) ||
        !['exact', 'lower', 'upper'].includes(line.score.bound)
      ) {
        throw new Error('Invalid principal variation')
      }

      const chess = replayMoves(rootMoves)

      const moves = line.pv.map(uci => playUci(chess, uci))

      const firstMove = moves[0]

      const pieceName = pieceNames[firstMove.piece]

      return {
        rank: line.rank,
        uci: line.pv[0],
        score: line.score,
        depth: line.depth,
        san: moves.map(move => move.san),
        description: `${pieceName[0].toUpperCase()}${pieceName.slice(1)} ${firstMove.from} → ${firstMove.to}`,
        facts: moveFacts(moves[0]),
        scoreText: describeScore(line.score, root.turn() === 'w' ? 'white' : 'black'),
      }
    })

    const first = lines.find(line => line.rank === 1)!

    return {
      bestMove: top.pv[0],
      bestMoveSan: first.san[0],
      summary: `The engine ranks ${first.san[0]} first at depth ${first.depth}${analysis.complete ? ' after this bounded search' : ' so far'}. This is analysis, not a guarantee of best play.`,
      lines,
    }
  } catch {
    return null
  }
}
