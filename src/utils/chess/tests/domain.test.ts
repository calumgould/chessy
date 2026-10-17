import { Chess } from 'chess.js'

import type { AnalysisResult } from '@/types/analysis'
import type { BoardRecord } from '@/types/boards'
import { validateAnalysisEvidence } from '@/utils/chess/analysisEvidence'
import { explainAnalysis } from '@/utils/chess/explanations'
import {
  getBoardHistory,
  getBoardPosition,
  playUci,
  positionKey,
  replayMoves,
} from '@/utils/chess/position'

const board = (moves: string[] = []): BoardRecord => ({
  id: 'one',
  name: 'Board',
  moves,
  cursor: moves.length,
  orientation: 'white',
  createdAt: 1,
  updatedAt: 1,
})

const result = (record: BoardRecord): AnalysisResult => ({
  boardId: record.id,
  positionKey: positionKey(record),
  requestId: '7',
  lines: [
    {
      rank: 1,
      depth: 12,
      score: { unit: 'cp', value: 32, bound: 'exact' },
      pv: ['e2e4', 'e7e5', 'g1f3'],
    },
  ],
  bestMove: 'e2e4',
  complete: true,
})

const expected = { requestId: '7' }

describe('domain', () => {
  it.each([
    { uci: 'e2e4q' },
    { uci: 'g1f3q' },
    { uci: 'a1a8q', fen: '4k3/8/8/8/8/8/8/R3K3 w Q - 0 1' },
  ])('rejects a promotion suffix on a non-promotion: $uci', ({ uci, fen }) => {
    const chess = new Chess(fen)
    const before = chess.fen()

    expect(() => playUci(chess, uci)).toThrow(`Illegal move: ${uci}`)
    expect(chess.fen()).toBe(before)
    expect(chess.history()).toEqual([])
  })

  it('requires a promotion piece and preserves legal underpromotion move details', () => {
    const chess = replayMoves(['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2'])
    const before = chess.fen()
    const history = chess.history()

    expect(() => playUci(chess, 'b7a8')).toThrow('Illegal move: b7a8')
    expect(chess.fen()).toBe(before)
    expect(chess.history()).toEqual(history)

    const move = playUci(chess, 'b7a8n')

    expect(move).toMatchObject({
      lan: 'b7a8n',
      san: 'bxa8=N',
      promotion: 'n',
      captured: 'r',
      before,
      after: chess.fen(),
    })

    expect(chess.get('a8')?.type).toBe('n')
  })

  it('visible identity excludes redo but preserves repetition context', () => {
    const repeated = board(['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'])

    expect(getBoardPosition(repeated).threefoldClaimAvailable).toBe(true)
    expect(getBoardPosition(repeated).noLegalMoves).toBe(false)
    expect(positionKey(repeated)).not.toBe(positionKey(board()))

    const history = board(['e2e4', 'e7e5'])

    history.cursor = 1
    expect(positionKey(history)).toBe(positionKey(board(['e2e4'])))
    expect(getBoardHistory(history).map(move => [move.san, move.visible])).toStrictEqual([
      ['e4', true],
      ['e5', false],
    ])
  })

  it('explanations use validated SAN, observed facts and root-side bounded scores', () => {
    const record = board()

    const analysis = result(record)

    const explanation = explainAnalysis(record, analysis, expected)!

    expect(explanation.lines[0].description).toBe('Pawn e2 → e4')
    expect(explanation.lines[0].san).toStrictEqual(['e4', 'e5', 'Nf3'])
    expect(explanation.lines[0].facts).toStrictEqual([
      'Places a pawn on the central square e4.',
      'The pawn now controls d5.',
    ])

    expect(explanation.summary).toMatch(/depth 12.*bounded search/)
    expect(explanation.lines[0].scoreText).toMatch(/White to move: \+0.32.*not material/)

    const mateBoard = board(['f2f3', 'e7e5', 'g2g4'])

    const mate = result(mateBoard)

    mate.bestMove = 'd8h4'
    mate.lines = [
      { rank: 1, depth: 3, score: { unit: 'mate', value: 1, bound: 'lower' }, pv: ['d8h4'] },
    ]

    const mateExplanation = explainAnalysis(mateBoard, mate, expected)!

    expect(mateExplanation.bestMoveSan).toBe('Qh4#')
    expect(mateExplanation.lines[0].facts).toStrictEqual(['Gives checkmate.'])
    expect(mateExplanation.lines[0].scoreText).toBe('Black to move: mate +1 (lower bound)')
  })

  it('quiet development reasons come from the played piece and actual central attacks', () => {
    const record = board()

    const analysis = result(record)

    analysis.bestMove = 'g1f3'
    analysis.lines = [{ ...analysis.lines[0], pv: ['g1f3'] }]

    const explanation = explainAnalysis(record, analysis, expected)!

    expect(explanation.lines[0].description).toBe('Knight g1 → f3')
    expect(explanation.lines[0].facts).toStrictEqual([
      'Develops the knight from the back rank.',
      'The knight now controls d4 and e5.',
    ])
  })

  it('post-promotion control facts name the promoted piece', () => {
    const record = board(['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2'])

    const analysis = result(record)

    analysis.bestMove = 'b7a8b'
    analysis.lines = [{ ...analysis.lines[0], pv: ['b7a8b'] }]

    const line = explainAnalysis(record, analysis, expected)!.lines[0]

    expect(line.description).toBe('Pawn b7 → a8')
    expect(line.san).toStrictEqual(['bxa8=B'])
    expect(line.facts).toContain('Promotes to a bishop.')

    const facts = line.facts

    expect(facts.includes('The bishop now controls e4 and d5.')).toBeTruthy()
    expect(!facts.some(fact => fact.startsWith('The pawn now controls'))).toBeTruthy()
  })

  it('castling descriptions follow the legally replayed king move', () => {
    const record = board(['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1c4', 'g8f6'])

    const analysis = result(record)

    analysis.bestMove = 'e1g1'
    analysis.lines = [{ ...analysis.lines[0], pv: ['e1g1'] }]

    const line = explainAnalysis(record, analysis, expected)!.lines[0]

    expect(line.description).toBe('King e1 → g1')
    expect(line.san).toStrictEqual(['O-O'])
    expect(line.facts).toContain('Castles kingside.')
  })

  it('replays each ranked alternative from the full visible history and excludes redo', () => {
    const record = board(['e2e4', 'e7e5', 'g1f3'])

    record.cursor = 1

    const analysis = result(record)

    analysis.bestMove = 'e7e5'
    analysis.lines = [
      { ...analysis.lines[0], rank: 3, pv: ['e7e6', 'd2d4'] },
      { ...analysis.lines[0], rank: 1, pv: ['e7e5', 'g1f3'] },
      { ...analysis.lines[0], rank: 2, pv: ['c7c5', 'g1f3'] },
    ]

    const explanation = explainAnalysis(record, analysis, expected)!

    expect(explanation.bestMove).toBe('e7e5')
    expect(explanation.bestMoveSan).toBe('e5')
    expect(explanation.lines.map(line => [line.rank, line.uci, line.san])).toEqual([
      [1, 'e7e5', ['e5', 'Nf3']],
      [2, 'c7c5', ['c5', 'Nf3']],
      [3, 'e7e6', ['e6', 'd4']],
    ])

    expect(explanation.lines.every(line => line.scoreText.startsWith('Black to move'))).toBe(true)
    expect(explanation.lines[1].score).toEqual(analysis.lines[2].score)

    analysis.lines = analysis.lines.filter(line => line.rank !== 3)
    expect(explainAnalysis(record, analysis, expected)?.lines).toHaveLength(2)
    analysis.lines = analysis.lines.filter(line => line.rank === 1)
    expect(explainAnalysis(record, analysis, expected)?.lines).toHaveLength(1)
  })

  it('rejects duplicate ranks or first moves, rank gaps and illegal alternative continuations', () => {
    const record = board()

    const analysis = result(record)

    const top = analysis.lines[0]

    for (const lines of [
      [],
      [top, { ...top, pv: ['d2d4'] }],
      [top, { ...top, rank: 2 as const }],
      [top, { ...top, rank: 3 as const, pv: ['d2d4'] }],
      [top, { ...top, rank: 2 as const, pv: ['d2d4', 'd7d4'] }],
      [top, { ...top, rank: 2 as const, pv: [] }],
      [top, { ...top, rank: 2 as const, pv: ['e7e5'] }],
      [top, { ...top, rank: 2 as const, pv: ['d2d4'], score: { ...top.score, value: NaN } }],
      Array(1),
      [{ ...top, pv: Array(1) }],
      [{ ...top, depth: -1 }],
      [{ ...top, score: { ...top.score, value: Infinity } }],
    ]) {
      expect(explainAnalysis(record, { ...analysis, lines }, expected)).toBeNull()
    }
  })

  it('validates continuations without mutating a history-aware root or caller evidence', () => {
    const record = board(['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'])
    const root = replayMoves(record.moves)
    const analysis = result(record)
    const before = JSON.stringify(analysis)
    const history = root.history()
    const identity = { boardId: record.id, positionKey: positionKey(record), ...expected }
    const evidence = validateAnalysisEvidence(root, analysis, identity)!

    expect(evidence.lines[0].moves.map(move => move.san)).toEqual(['e4', 'e5', 'Nf3'])
    expect(root.history()).toEqual(history)
    expect(root.isThreefoldRepetition()).toBe(true)
    expect(JSON.stringify(analysis)).toBe(before)
    evidence.lines[0].score.value = 99
    expect(JSON.stringify(analysis)).toBe(before)
    analysis.lines[0].pv.push('a1a8')
    expect(validateAnalysisEvidence(root, analysis, identity)).toBeNull()
    expect(root.history()).toEqual(history)
  })

  it('live explanations accept finite fractional scores and zero depth', () => {
    const record = board()
    const analysis = result(record)

    analysis.lines[0].depth = 0
    analysis.lines[0].score.value = 0.5
    expect(explainAnalysis(record, analysis, expected)?.lines[0]).toMatchObject({
      depth: 0,
      score: { value: 0.5 },
    })
  })

  it('explanations reject stale owners, illegal PVs and terminal bestmove mismatch', () => {
    const record = board()

    const analysis = result(record)

    for (const change of [
      { boardId: 'other' },
      { requestId: '8' },
      { positionKey: 'old' },
      { bestMove: 'd2d4' },
      { bestMove: null },
      { lines: [{ ...analysis.lines[0], pv: ['e2e4', 'e7e4'] }] },
      { lines: [{ ...analysis.lines[0], pv: [] }] },
    ]) {
      expect(explainAnalysis(record, { ...analysis, ...change }, expected)).toBe(null)
    }

    const terminal = board(['f2f3', 'e7e5', 'g2g4', 'd8h4'])

    expect(explainAnalysis(terminal, result(terminal), expected)).toBe(null)
  })
})
