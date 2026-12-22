import { Chess, type Move } from 'chess.js'

import type { AnalysisResult, EngineScore } from '@/types/analysis'
import type { BoardRecord } from '@/types/boards'
import type { MoveGrade } from '@/types/games'
import { colorToOrientation, getOppositeOrientation } from '@/utils/chess/board/orientation'
import { positionKey, replayMoves, visibleMoves } from '@/utils/chess/board/position'
import { exactCp, expectedPoints, gradePointLoss } from '@/utils/chess/review/moveGrading'
import formatLabel from '@/utils/formatLabel'

import validateAnalysisEvidence from './analysisEvidence'
import { toWhiteScore } from './formatScore'

const pieceNames = { p: 'pawn', n: 'knight', b: 'bishop', r: 'rook', q: 'queen', k: 'king' }

const moveAction = (move: Move): string => {
  if (move.isKingsideCastle() || move.isQueensideCastle()) {
    return `castle ${move.isKingsideCastle() ? 'kingside' : 'queenside'}`
  }

  if (move.captured) {
    return `capture the ${pieceNames[move.captured]} on ${move.isEnPassant() ? `${move.to[0]}${move.from[1]}` : move.to} with the ${pieceNames[move.piece]}`
  }

  return `move the ${pieceNames[move.piece]} from ${move.from} to ${move.to}`
}

const moveFacts = (move: Move): string[] => {
  const facts: string[] = []

  if (move.isEnPassant()) {
    facts.push('This is an en passant capture.')
  }

  if (move.promotion) {
    facts.push(`Promotes to a ${pieceNames[move.promotion]}.`)
  }

  if (move.san.endsWith('#')) {
    facts.push('Gives checkmate.')

    return facts
  }

  if (move.san.endsWith('+')) {
    facts.push('Gives check.')
  }

  if (move.captured || move.promotion || facts.length) {
    return facts
  }

  const develops =
    (move.piece === 'n' || move.piece === 'b') &&
    move.from[1] === (move.color === 'w' ? '1' : '8') &&
    move.to[1] !== move.from[1]

  if (develops) {
    facts.push(`Brings the ${pieceNames[move.piece]} into play.`)
  } else if (['d4', 'e4', 'd5', 'e5'].includes(move.to)) {
    facts.push(`The ${pieceNames[move.piece]} takes a central square.`)
  }

  const before = new Chess(move.before)
  const after = new Chess(move.after)
  const centralControl = (['d4', 'e4', 'd5', 'e5'] as const).filter(
    (square) =>
      after.attackers(square, move.color).includes(move.to) &&
      !before.attackers(square, move.color).includes(move.from)
  )

  if (centralControl.length && !facts.length) {
    facts.push(
      `The ${pieceNames[move.piece]} now also attacks ${centralControl.join(' and ')} in the centre.`
    )
  }

  return facts
}

const continuationAction = (move: Move): string => {
  let action = moveAction(move)

  if (move.promotion) {
    action += ` and promote to a ${pieceNames[move.promotion]}`
  }

  if (move.san.endsWith('#')) {
    action += ', giving checkmate'
  } else if (move.san.endsWith('+')) {
    action += ', giving check'
  }

  return action
}

export const describeScore = (score: EngineScore, turn: 'white' | 'black'): string => {
  const side = formatLabel(turn)

  if (score.unit === 'mate') {
    const winner = formatLabel(score.value > 0 ? turn : getOppositeOrientation(turn))
    const estimate =
      score.value === 0
        ? `${side} is checkmated`
        : `${winner} can force mate in ${Math.abs(score.value)} ${Math.abs(score.value) === 1 ? 'move' : 'moves'}`

    if (score.bound === 'exact') {
      return `Stockfish finds that ${estimate}.`
    }

    const possibleMate =
      score.value === 0
        ? `checkmate against ${side}`
        : `mate in ${Math.abs(score.value)} ${Math.abs(score.value) === 1 ? 'move' : 'moves'} for ${winner}`

    return `Stockfish reports a possible ${possibleMate}. The position may be ${score.bound === 'lower' ? 'better' : 'worse'} for ${side} than this estimate, so the outcome and timing are not confirmed.`
  }

  const value = score.value / 100
  const signed = `${value > 0 ? '+' : ''}${value.toFixed(2)}`
  const limit = score.bound === 'exact' ? '' : score.bound === 'lower' ? 'at least ' : 'at most '

  if (score.value === 0 && score.bound === 'exact') {
    return 'Stockfish rates the position as even (0.00 pawns).'
  }

  return `Stockfish's evaluation is ${limit}${signed} pawns from ${side}'s side, not a count of material.`
}

export const describeWhiteScore = (score: EngineScore, turn: 'white' | 'black'): string => {
  if (score.unit === 'mate') {
    return describeScore(score, turn)
  }

  const white = toWhiteScore(score, turn)

  if (white.bound !== 'exact') {
    return `The evaluation is ${white.bound === 'lower' ? 'at least' : 'at most'} ${(white.value / 100).toFixed(2)} from White’s side; the exact advantage is uncertain.`
  }

  return white.value === 0
    ? 'The position is even.'
    : `${white.value > 0 ? 'White' : 'Black'} has the advantage with best play.`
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

  const evidence = validateAnalysisEvidence(root, analysis, {
    boardId: board.id,
    positionKey: positionKey(board),
    ...expected,
  })

  if (!evidence) {
    return null
  }

  try {
    const explainLine = (line: (typeof evidence.lines)[number]) => {
      const { moves } = line
      const firstMove = moves[0]

      const facts = moveFacts(firstMove)
      const reply = moves[1]
      const followUp = moves[2]

      if (reply) {
        facts.push(
          `Stockfish expects ${formatLabel(colorToOrientation(reply.color))} to ${continuationAction(reply)}.`
        )
      }

      if (followUp && (followUp.captured || followUp.promotion || /[+#]$/.test(followUp.san))) {
        facts.push(
          `In this line, ${formatLabel(colorToOrientation(followUp.color))} would then ${continuationAction(followUp)}.`
        )
      }

      const best = evidence.lines[0]
      const bestCp = exactCp(best.score)
      const candidateCp = exactCp(line.score)
      const lossCp =
        bestCp !== null &&
        candidateCp !== null &&
        best.depth > 0 &&
        line.depth === best.depth &&
        candidateCp <= bestCp
          ? bestCp - candidateCp
          : undefined

      return {
        lossCp,
        rank: line.rank,
        uci: line.pv[0],
        score: line.score,
        depth: line.depth,
        san: moves.map((move) => move.san),
        description: formatLabel(moveAction(firstMove)),
        facts,
        scoreText: describeScore(line.score, colorToOrientation(root.turn())),
      }
    }

    const lines = evidence.lines.filter((line) => line.rank <= 3).map(explainLine)
    const best = evidence.lines[0]
    const bestCp = exactCp(best.score)
    const grades = ['excellent', 'good', 'inaccuracy', 'mistake', 'blunder'] as const
    const selected = new Map<MoveGrade, { line: (typeof evidence.lines)[number]; lossCp: number }>()

    if (bestCp !== null && best.depth > 0) {
      for (const line of evidence.lines) {
        const cp = exactCp(line.score)

        if (line.rank <= 3 || cp === null || line.depth !== best.depth || cp > bestCp) {
          continue
        }

        const grade = gradePointLoss(Math.max(0, expectedPoints(bestCp) - expectedPoints(cp)))

        if (!selected.has(grade)) {
          selected.set(grade, { line, lossCp: bestCp - cp })
        }
      }
    }

    const gradedMoves = grades.flatMap((grade) => {
      const candidate = selected.get(grade)

      return candidate ? [{ ...explainLine(candidate.line), grade, lossCp: candidate.lossCp }] : []
    })

    const first = lines.find((line) => line.rank === 1)!

    return {
      bestMove: evidence.bestMove,
      bestMoveSan: first.san[0],
      summary: `Stockfish prefers ${first.san[0]}${analysis.complete ? '' : ' so far'}. ${first.scoreText}`,
      lines,
      gradedMoves,
    }
  } catch {
    return null
  }
}
