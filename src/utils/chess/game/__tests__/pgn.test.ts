import { DEFAULT_POSITION } from 'chess.js'

import { replayMoves } from '@/utils/chess/board/position'
import parsePgn, { maxGamePlies, maxPgnCharacters } from '@/utils/chess/game/pgn'

const pgn = `[Event "Live Chess"]
[Site "Chess.com"]
[White "Alice"]
[Black "Bob"]
[Result "0-1"]
[Termination "Bob won by resignation"]
[TimeControl "600"]

1. e4 {a comment} e5 (1... c5 2. Nf3) 2. Nf3 $1 Nc6 3. Bb5 a6 4. Ba4 Nf6
5. O-O Be7 0-1`

test('imports only ordered mainline moves and preserves Chess.com headers and resignation', () => {
  const parsed = parsePgn(pgn)

  expect(parsed).toEqual({
    suggestedName: 'Alice vs Bob',
    whitePlayer: 'Alice',
    blackPlayer: 'Bob',
    headers: {
      Event: 'Live Chess',
      Site: 'Chess.com',
      White: 'Alice',
      Black: 'Bob',
      Result: '0-1',
      Termination: 'Bob won by resignation',
      TimeControl: '600',
    },
    moves: ['e2e4', 'e7e5', 'g1f3', 'b8c6', 'f1b5', 'a7a6', 'b5a4', 'g8f6', 'e1g1', 'f8e7'],
  })

  expect(replayMoves(parsed.moves).isCheckmate()).toBe(false)
})

test.each([
  ['[White " Calum "]\n[Black " Dean "]', 'Calum', 'Dean'],
  ['[White "?"]\n[Black "Dean"]', null, 'Dean'],
  ['[White "Calum"]\n[Black " ? "]', 'Calum', null],
  ['[White " "]', null, null],
  ['', null, null],
])(
  'infers each optional player independently from headers: %s',
  (headers, whitePlayer, blackPlayer) => {
    const parsed = parsePgn(`${headers}\n1. e4 *`)

    expect(parsed).toMatchObject({ whitePlayer, blackPlayer })
    expect(parsed.suggestedName).toBe(
      whitePlayer && blackPlayer ? `${whitePlayer} vs ${blackPlayer}` : 'Imported game'
    )
  }
)

test('imports the supplied 49-ply Chess.com game through Qxd8 checkmate', () => {
  const parsed = parsePgn(`[White "calumgould"]
[Black "Wendy"]
[Result "1-0"]


e4 e5 2. Nf3 Nc6 3. Bb5 Nf6 4. O-O Nxe4 5. Re1 Nf6 6. d4 e4 7. Nc3 Qe7 8. Bg5 d5 9. Nxd5 Qd6 10. Nxf6+ gxf6 11. Rxe4+ Kd8 12. Ne5 Bf5 13. Nxf7+ Kd7 14. Nxd6 Bxd6 15. Bh4 Bxe4 16. Qg4+ f5 17. Qg7+ Be7 18. Qxe7+ Kc8 19. Qg7 Re8 20. Qf7 Rd8 21. Bxd8 Kxd8 22. d5 Kc8 23. Qe8+ Nd8 24. Bd7+ Kb8 25. Qxd8# 1-0`)
  const chess = replayMoves(parsed.moves)

  expect(parsed.headers).toEqual({ White: 'calumgould', Black: 'Wendy', Result: '1-0' })
  expect(parsed.suggestedName).toBe('calumgould vs Wendy')
  expect(parsed.moves).toHaveLength(49)
  expect(parsed.moves[0]).toBe('e2e4')
  expect(parsed.moves.at(-1)).toBe('e8d8')
  expect(chess.history().at(-1)).toBe('Qxd8#')
  expect(chess.isCheckmate()).toBe(true)
})

test('accepts headerless games and an explicit standard starting position', () => {
  expect(parsePgn('1. d4 d5 *')).toMatchObject({
    headers: {},
    moves: ['d2d4', 'd7d5'],
    suggestedName: 'Imported game',
  })

  expect(parsePgn(`[SetUp "1"]\n[FEN "${DEFAULT_POSITION}"]\n1. e4 *`).moves).toEqual(['e2e4'])
})

test('preserves explicit result headers and retains a headerless declared outcome', () => {
  expect(parsePgn('[Result "0-1"]\n1. e4 1-0').headers.Result).toBe('0-1')
  expect(parsePgn('[result "0-1"]\n1. e4 1-0').headers).toEqual({ result: '0-1' })
  expect(parsePgn('1. e4 1-0').headers).toEqual({ Result: '1-0' })
  expect(parsePgn('1. e4 0-1').headers).toEqual({ Result: '0-1' })
  expect(parsePgn('1. e4 1/2-1/2').headers).toEqual({ Result: '1/2-1/2' })
  expect(parsePgn('1. e4 *').headers).toEqual({})
})

test.each([
  '',
  'not a game',
  '[White "Alice"]\n*',
  '1. e5 *',
  '1. e4 e5 2. Ke2 Ke7 3. -- *',
  '1. e4 {unclosed',
  '1. e4 1-0\n1. d4 0-1',
  `${pgn}\n\n${pgn}`,
  '[Variant "Chess960"]\n1. e4 *',
  '[SetUp "1"]\n1. e4 *',
  '[SetUp "2"]\n1. e4 *',
  '[FEN "8/8/8/8/8/8/4K3/6k1 w - - 0 1"]\n1. Kf3 *',
  '[fen "8/8/8/8/8/8/4K3/6k1 w - - 0 1"]\n1. Kf3 *',
])('rejects invalid, empty, multi-game and unsupported PGN: %s', (input) => {
  expect(() => parsePgn(input)).toThrow(expect.objectContaining({ code: 'command.invalid' }))
})

test('rejects a legal mainline beyond the engine history limit without truncating it', () => {
  const longGame = `${'Nf3 Nf6 Ng1 Ng8 '.repeat(maxGamePlies / 4)}Nf3 *`

  expect(longGame.length).toBeLessThan(maxPgnCharacters)
  expect(() => parsePgn(longGame)).toThrow(expect.objectContaining({ code: 'command.invalid' }))
})

test('rejects oversized input before parsing', () => {
  expect(() => parsePgn(' '.repeat(maxPgnCharacters) + '1. e4')).toThrow('too large')
})
