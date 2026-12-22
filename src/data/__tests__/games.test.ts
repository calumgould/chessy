import { Chess } from 'chess.js'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'

import createCommands from '@/data/commands'
import {
  readActiveBoard,
  readBoard,
  readBoardSummaries,
  readGameMetadata,
  readGameReview,
  readGameReviewPresence,
  readReviewGames,
  readSelectedReviewData,
} from '@/data/queries'
import type { GameReview } from '@/types/games'
import { playUci, positionKey, replayMoves } from '@/utils/chess/board/position'
import { maxReviewPvPlies } from '@/utils/chess/review/review'
import createExpoClient from '@testing/utils/expoClient'

import migrations from '../../../drizzle/migrations'

let database: ReturnType<typeof createExpoClient>
let commands: ReturnType<typeof createCommands>

beforeEach(async () => {
  database = createExpoClient()
  await migrate(database.db, migrations)
  commands = createCommands(database.db)
})

afterEach(() => database.native.close())

const pgn = '[White "Alice"]\n[Black "Bob"]\n[Result "0-1"]\n1. e4 e5 0-1'

const reviewFor = (sourceMoves: string[]): GameReview => {
  const chess = new Chess()

  return {
    version: 1,
    engineVersion: 'Stockfish 19',
    profile: 'quick',
    nodes: 25000,
    createdAt: 100,
    sourceMoves,
    positions: Array.from({ length: sourceMoves.length + 1 }, (_, ply) => {
      if (ply) {
        playUci(chess, sourceMoves[ply - 1])
      }

      const lines = chess.isInsufficientMaterial()
        ? []
        : chess
            .moves({ verbose: true })
            .slice(0, 3)
            .map((move, index) => ({
              rank: (index + 1) as 1 | 2 | 3,
              depth: 4,
              nodes: 25000,
              score: { unit: 'cp' as const, value: 20, bound: 'exact' as const },
              pv: [move.lan],
            }))

      return { ply, bestMove: lines[0]?.pv[0] ?? null, lines }
    }),
  }
}

const move = (id: string, uci: string) => {
  const board = readBoard(database.db, id)!

  commands.playMove({ boardId: id, positionKey: positionKey(board), uci })
}

test('import atomically stores a named, active board, ordered history, end preview and headers', () => {
  commands.createBoard('Existing')

  const id = commands.importPgn(pgn)

  expect(readActiveBoard(database.db)).toMatchObject({
    id,
    name: 'Alice vs Bob',
    whitePlayer: 'Alice',
    blackPlayer: 'Bob',
    cursor: 2,
    moves: ['e2e4', 'e7e5'],
    orientation: 'white',
  })

  expect(readBoardSummaries(database.db).find((board) => board.id === id)).toMatchObject({
    currentFen: replayMoves(['e2e4', 'e7e5']).fen(),
    lastMoveSan: 'e5',
    completed: true,
    gameStatus: { finished: true, result: '0-1', reason: 'declared' },
  })

  expect(readGameMetadata(database.db, id)).toEqual({
    boardId: id,
    importedAt: readBoard(database.db, id)!.createdAt,
    headers: { White: 'Alice', Black: 'Bob', Result: '0-1' },
  })

  expect(readGameReview(database.db, id)).toBeNull()
  expect(readBoard(database.db, commands.importPgn('1. d4 *', '  My game  '))?.name).toBe('My game')
})

test('imported players can be edited or cleared without changing header provenance', () => {
  const id = commands.importPgn(pgn, 'My game', {
    whitePlayer: ' Calum ',
    blackPlayer: ' ',
  })

  expect(readBoard(database.db, id)).toMatchObject({ whitePlayer: 'Calum', blackPlayer: null })
  expect(readReviewGames(database.db)[0]).toMatchObject({
    id,
    name: 'My game',
    whitePlayer: 'Calum',
    blackPlayer: null,
  })

  expect(readBoardSummaries(database.db)[0]).toMatchObject({
    whitePlayer: 'Calum',
    blackPlayer: null,
  })

  commands.updateBoardDetails(id, 'Still my game', { whitePlayer: null, blackPlayer: ' Dean ' })
  expect(readSelectedReviewData(database.db, id).board).toMatchObject({
    whitePlayer: null,
    blackPlayer: 'Dean',
  })

  expect(readGameMetadata(database.db, id)?.headers).toEqual({
    White: 'Alice',
    Black: 'Bob',
    Result: '0-1',
  })

  const partial = commands.importPgn('[White "?"]\n[Black "Dean"]\n1. d4 *')

  expect(readBoard(database.db, partial)).toMatchObject({ whitePlayer: null, blackPlayer: 'Dean' })
})

test.each(['', '1. e5 *', `${pgn}\n${pgn}`, ' '.repeat(100001), '[White "Nobody"]\n*'])(
  'invalid imports make no writes',
  (input) => {
    commands.createBoard('Existing')

    const before = database.native.prepare('SELECT total_changes() AS count').get()

    expect(() => commands.importPgn(input)).toThrow()
    expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
    expect(readBoardSummaries(database.db)).toHaveLength(1)
    expect(() => commands.importPgn(pgn, ' ')).toThrow()
    expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
  }
)

test.each([
  ['moves', 'INSERT'],
  ['game_metadata', 'INSERT'],
  ['settings', 'UPDATE'],
])('failed import at %s rolls back every row and active selection', (table, operation) => {
  const id = commands.createBoard('Existing')

  database.native.exec(`CREATE TRIGGER fail_import BEFORE ${operation} ON ${table}
    BEGIN SELECT RAISE(ABORT, 'disk failure'); END`)

  expect(() =>
    commands.importPgn(pgn, 'Edited import', { whitePlayer: 'Calum', blackPlayer: 'Dean' })
  ).toThrow('disk failure')

  expect(readActiveBoard(database.db)?.id).toBe(id)
  expect(readBoardSummaries(database.db)).toHaveLength(1)
  expect(database.native.prepare('SELECT * FROM moves').all()).toEqual([])
  expect(database.native.prepare('SELECT * FROM game_metadata').all()).toEqual([])
})

test('saves one complete review, round trips terminal evidence, and avoids identical writes', () => {
  const id = commands.importPgn('1. f3 e5 2. g4 Qh4# 0-1')
  const review = reviewFor(readBoard(database.db, id)!.moves)

  expect(review.positions.at(-1)).toEqual({ ply: 4, bestMove: null, lines: [] })
  expect(commands.saveGameReview(id, review)).toBe(true)
  expect(readGameReview(database.db, id)).toEqual(review)

  const before = database.native.prepare('SELECT total_changes() AS count').get()

  expect(commands.saveGameReview(id, review)).toBe(false)
  expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
  expect(() => commands.saveGameReview(id, { ...review, createdAt: 101 })).toThrow(
    'already has a completed review'
  )

  expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
  expect(readGameReview(database.db, id)).toEqual(review)
  expect(database.native.prepare('SELECT * FROM game_reviews').all()).toHaveLength(1)
})

test('cursor, name, orientation and active selection do not invalidate or block saving reviews', () => {
  const id = commands.importPgn(pgn)
  const review = reviewFor(readBoard(database.db, id)!.moves)

  commands.setCursor(id, 0)
  commands.updateBoardDetails(id, 'Renamed', { whitePlayer: 'Calum', blackPlayer: 'Dean' })
  commands.setOrientation(id, 'black')
  commands.createBoard('Other')
  expect(commands.saveGameReview(id, review)).toBe(true)
  expect(readGameReview(database.db, id)).toEqual(review)
  commands.setCursor(id, 1)
  commands.updateBoardDetails(id, 'Again', { whitePlayer: null, blackPlayer: null })
  commands.setOrientation(id, 'white')
  expect(readGameReview(database.db, id)).toEqual(review)
})

test('a matching final redo keeps its full-source review, while an appended move invalidates it', () => {
  const id = commands.importPgn('[Result "*"]\n1. e4 e5 *')
  const review = reviewFor(readBoard(database.db, id)!.moves)

  commands.saveGameReview(id, review)
  commands.setCursor(id, 1)
  move(id, 'e7e5')
  expect(readBoard(database.db, id)).toMatchObject({ cursor: 2, moves: review.sourceMoves })
  expect(readBoardSummaries(database.db)[0]).toMatchObject({
    currentFen: replayMoves(review.sourceMoves).fen(),
    lastMoveSan: 'e5',
  })

  expect(readGameReview(database.db, id)).toEqual(review)
  move(id, 'g1f3')
  expect(readBoard(database.db, id)?.moves).toEqual([...review.sourceMoves, 'g1f3'])
  expect(readGameReview(database.db, id)).toBeNull()
})

test('legal move commits invalidate reviews; failed moves restore evidence and redo atomically', () => {
  const id = commands.importPgn('1. e4 e5 *')
  const review = reviewFor(readBoard(database.db, id)!.moves)

  commands.saveGameReview(id, review)
  commands.setCursor(id, 1)
  expect(() => move(id, 'a1a8')).toThrow()
  expect(readGameReview(database.db, id)).toEqual(review)
  database.native.exec(`CREATE TRIGGER fail_move BEFORE UPDATE ON boards
    BEGIN SELECT RAISE(ABORT, 'disk failure'); END`)

  expect(() => move(id, 'c7c5')).toThrow('disk failure')
  expect(readBoard(database.db, id)?.moves).toEqual(review.sourceMoves)
  expect(readGameReview(database.db, id)).toEqual(review)
  database.native.exec('DROP TRIGGER fail_move')
  move(id, 'c7c5')
  expect(readGameReview(database.db, id)).toBeNull()
  expect(() => commands.saveGameReview(id, review)).toThrow(
    expect.objectContaining({ code: 'command.stale' })
  )
})

test('stale review checks compare full ordered moves, not cursor or final FEN', () => {
  const id = commands.importPgn('1. Nf3 Nf6 2. Ng1 Ng8 *')
  const otherHistory = reviewFor(['b1c3', 'b8c6', 'c3b1', 'c6b8'])

  expect(replayMoves(otherHistory.sourceMoves).fen()).toBe(
    replayMoves(readBoard(database.db, id)!.moves).fen()
  )

  expect(() => commands.saveGameReview(id, otherHistory)).toThrow(
    expect.objectContaining({ code: 'command.stale' })
  )

  expect(() => commands.saveGameReview('missing', otherHistory)).toThrow(
    expect.objectContaining({ code: 'command.missing' })
  )
})

test.each([
  (review: GameReview) => {
    review.version = 2 as 1
  },
  (review: GameReview) => {
    review.positions.pop()
  },
  (review: GameReview) => {
    review.positions = Array(review.positions.length)
  },
  (review: GameReview) => {
    review.positions[0].ply = 1
  },
  (review: GameReview) => {
    review.positions[0].lines = []
  },
  (review: GameReview) => {
    delete review.positions[0].lines[1]
  },
  (review: GameReview) => {
    review.positions[0].bestMove = 'a1a8'
  },
  (review: GameReview) => {
    review.positions[0].lines[0].pv = ['a1a8']
  },
  (review: GameReview) => {
    review.positions[0].lines[1].pv = review.positions[0].lines[0].pv
  },
  (review: GameReview) => {
    review.positions[0].lines[0].rank = 2
  },
  (review: GameReview) => {
    review.positions[0].lines[0].depth = -1
  },
  (review: GameReview) => {
    review.positions[0].lines[0].score.value = NaN
  },
  (review: GameReview) => {
    review.positions[0].lines[0].score.bound = 'invalid' as 'exact'
  },
  (review: GameReview) => {
    review.positions[0].lines[0].nodes = -1
  },
  (review: GameReview) => {
    review.positions[0].lines[0].pv = Array(maxReviewPvPlies + 1).fill('e2e4')
  },
  (review: GameReview) => {
    review.nodes = 100
  },
  (review: GameReview) => {
    review.profile = 'unknown' as 'quick'
  },
  (review: GameReview) => {
    review.engineVersion = ''
  },
  (review: GameReview) => {
    review.createdAt = -1
  },
  (review: GameReview) => {
    review.engineVersion = ' \n '
  },
  (review: GameReview) => {
    review.positions[0].lines[0].depth = 0
  },
  (review: GameReview) => {
    review.positions[0].lines[0].score.value = 0.5
  },
  (review: GameReview) => {
    review.positions[0].lines[0].score.value = Number.MAX_SAFE_INTEGER + 1
  },
  (review: GameReview) => {
    review.createdAt = Number.MAX_SAFE_INTEGER + 1
  },
  (review: GameReview) => {
    delete review.sourceMoves[0]
  },
  (review: GameReview) => {
    delete review.positions[0].lines[0].pv[0]
  },
  (review: GameReview) => {
    review.sourceMoves = Array(4097).fill('e2e4')
  },
  (review: GameReview) => {
    review.engineVersion = 'x'.repeat(101)
  },
  (review: GameReview) => {
    review.positions[0].lines[0].score.value = '20' as unknown as number
  },
  (review: GameReview) => {
    Object.assign(review.positions[0].lines[0].score, { bound: undefined })
  },
  (review: GameReview) => {
    review.positions[0].lines[0].nodes = Number.MAX_SAFE_INTEGER + 1
  },
])(
  'malformed/incomplete review %#: rejects without writes or replacing saved evidence',
  (mutate) => {
    const id = commands.importPgn(pgn)
    const review = reviewFor(readBoard(database.db, id)!.moves)

    commands.saveGameReview(id, review)

    const invalid = structuredClone(review)
    const before = database.native.prepare('SELECT total_changes() AS count').get()

    mutate(invalid)
    expect(() => commands.saveGameReview(id, invalid)).toThrow(
      expect.objectContaining({ code: 'command.invalid' })
    )

    expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
    expect(readGameReview(database.db, id)).toEqual(review)
  }
)

test('review schemas strip unknown fields without normalizing the saved engine version', () => {
  const id = commands.importPgn(pgn)
  const review = reviewFor(readBoard(database.db, id)!.moves)

  review.engineVersion = '  Stockfish 19  '

  const input = structuredClone(review)

  Object.assign(input, { extra: true })
  Object.assign(input.positions[0], { extra: true })
  Object.assign(input.positions[0].lines[0], { extra: true })
  Object.assign(input.positions[0].lines[0].score, { extra: true })
  expect(commands.saveGameReview(id, input)).toBe(true)
  expect(readGameReview(database.db, id)).toStrictEqual(review)
  expect(database.native.prepare('SELECT review_json FROM game_reviews').get()).toEqual({
    review_json: JSON.stringify({
      version: review.version,
      engineVersion: review.engineVersion,
      profile: review.profile,
      nodes: review.nodes,
      sourceMoves: review.sourceMoves,
      createdAt: review.createdAt,
      positions: review.positions.map((position) => ({
        ...position,
        lines: position.lines.map(({ rank, depth, score, pv, nodes }) => ({
          rank,
          depth,
          score,
          pv,
          nodes,
        })),
      })),
    }),
  })

  expect(commands.saveGameReview(id, input)).toBe(false)
})

test.each([
  'null',
  '[]',
  '{"White":2}',
  '{"White":null}',
  '{"__proto__":2}',
  '{"__proto__":"hidden"}',
])('malformed metadata headers %s stay read errors', (headers) => {
  const id = commands.importPgn(pgn)

  database.native.prepare('UPDATE game_metadata SET headers_json = ?').run(headers)
  expect(() => readGameMetadata(database.db, id)).toThrow('invalid')
})

test.each([-1, 0.5, Number.MAX_SAFE_INTEGER + 1])(
  'invalid metadata timestamp %s remains a read error',
  (importedAt) => {
    const id = commands.importPgn(pgn)

    database.native.prepare('UPDATE game_metadata SET imported_at = ?').run(importedAt)
    expect(() => readGameMetadata(database.db, id)).toThrow()
  }
)

test('review list unions imports and finished manual games using full history and declared results', () => {
  const unfinished = commands.importPgn('[Result "*"]\n1. e4 *')
  const resigned = commands.importPgn(pgn)
  const importedMate = commands.importPgn('1. f3 e5 2. g4 Qh4# 0-1')
  const manualMate = commands.createBoard('Manual mate')

  for (const uci of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) {
    move(manualMate, uci)
  }

  commands.confirmCheckmate({
    boardId: manualMate,
    positionKey: positionKey(readBoard(database.db, manualMate)!),
  })
  commands.setCursor(manualMate, 0)
  commands.setOrientation(manualMate, 'black')
  commands.setCursor(importedMate, 1)

  const manualUnfinished = commands.createBoard('Manual unfinished')

  move(manualUnfinished, 'e2e4')

  const empty = commands.createBoard('Empty')

  database.native.prepare('INSERT INTO game_reviews VALUES (?, ?)').run(resigned, '{')

  const before = database.native.prepare('SELECT total_changes() AS count').get()
  const manualBefore = readBoard(database.db, manualMate)
  const importedBefore = readBoard(database.db, importedMate)
  const prepare = jest.spyOn(database.native, 'prepare')
  let games: ReturnType<typeof readReviewGames>

  try {
    games = readReviewGames(database.db)
    expect(prepare).toHaveBeenCalledTimes(1)
    expect(prepare.mock.calls[0][0]).not.toContain('review_json')
  } finally {
    prepare.mockRestore()
  }

  expect(readGameReviewPresence(database.db, resigned)).toBe(true)
  expect(readGameReviewPresence(database.db, importedMate)).toBe(false)
  expect(readGameReviewPresence(database.db, empty)).toBe(false)
  expect(readGameReviewPresence(database.db, 'missing')).toBe(false)

  const mateFen = replayMoves(['f2f3', 'e7e5', 'g2g4', 'd8h4']).fen()

  expect(games.map((game) => game.id).sort()).toEqual(
    [unfinished, resigned, importedMate, manualMate].sort()
  )

  expect(games.find((game) => game.id === manualMate)).toMatchObject({
    name: 'Manual mate',
    finalFen: mateFen,
    currentFen: replayMoves([]).fen(),
    cursor: 0,
    orientation: 'black',
    moveCount: 4,
    completed: true,
    imported: false,
    hasReview: false,
  })

  expect(games.find((game) => game.id === importedMate)).toMatchObject({
    completed: true,
    cursor: 1,
    currentFen: replayMoves(['f2f3']).fen(),
    finalFen: mateFen,
  })

  expect(games.find((game) => game.id === unfinished)).toMatchObject({
    completed: false,
    imported: true,
    finalFen: replayMoves(['e2e4']).fen(),
  })

  expect(games.find((game) => game.id === resigned)).toMatchObject({
    completed: true,
    hasReview: true,
    finalFen: replayMoves(['e2e4', 'e7e5']).fen(),
  })

  expect(games.every((game) => !('moves' in game) && !('reviewJson' in game))).toBe(true)
  expect(readActiveBoard(database.db)?.id).toBe(empty)
  expect(readBoard(database.db, manualMate)).toEqual(manualBefore)
  expect(readBoard(database.db, importedMate)).toEqual(importedBefore)
  expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)

  commands.activateBoard(manualMate)
  expect(() => move(manualMate, 'e2e4')).toThrow('This game is finished')
  expect(readReviewGames(database.db).some((game) => game.id === manualMate)).toBe(true)
})

test('review list throws on incomplete history and SQL read failures rather than returning empty games', () => {
  const id = commands.createBoard('Broken')

  database.native.prepare('INSERT INTO moves VALUES (?, 2, ?)').run(id, 'e2e4')
  expect(() => readReviewGames(database.db)).toThrow('Board history is incomplete')
  database.native.exec('DELETE FROM moves; DROP TABLE game_reviews')
  expect(() => readReviewGames(database.db)).toThrow()
})

test('completed review replacement is rejected before any write and keeps saved evidence', () => {
  const id = commands.importPgn(pgn)
  const review = reviewFor(readBoard(database.db, id)!.moves)

  commands.saveGameReview(id, review)
  database.native.exec(`CREATE TRIGGER fail_review BEFORE UPDATE ON game_reviews
    BEGIN SELECT RAISE(ABORT, 'disk failure'); END`)

  const before = database.native.prepare('SELECT total_changes() AS count').get()

  expect(() => commands.saveGameReview(id, { ...review, createdAt: 101 })).toThrow(
    'already has a completed review'
  )

  expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
  expect(readGameReview(database.db, id)).toEqual(review)
})

test('deleting a board cascades metadata and review without affecting another board', () => {
  const id = commands.importPgn(pgn)
  const other = commands.importPgn('1. d4 *')

  commands.saveGameReview(id, reviewFor(readBoard(database.db, id)!.moves))
  commands.saveGameReview(other, reviewFor(readBoard(database.db, other)!.moves))
  commands.deleteBoard(id)
  expect(readGameMetadata(database.db, id)).toBeNull()
  expect(readGameReview(database.db, id)).toBeNull()
  expect(database.native.prepare('SELECT * FROM game_metadata').all()).toHaveLength(1)
  expect(database.native.prepare('SELECT * FROM game_reviews').all()).toHaveLength(1)
  expect(readGameReview(database.db, other)).not.toBeNull()
})

test('corrupt evidence and database read failures throw rather than becoming an absent review', () => {
  const id = commands.importPgn(pgn)
  const review = reviewFor(readBoard(database.db, id)!.moves)

  commands.saveGameReview(id, review)
  database.native
    .prepare('UPDATE game_reviews SET review_json = ?')
    .run(JSON.stringify(reviewFor(['d2d4', 'd7d5'])))

  expect(() => readGameReview(database.db, id)).toThrow('does not match')
  database.native
    .prepare('UPDATE game_reviews SET review_json = ?')
    .run(JSON.stringify({ ...review, version: 2 }))

  expect(() => readGameReview(database.db, id)).toThrow('version')
  database.native.prepare('UPDATE game_reviews SET review_json = ?').run('{')
  expect(() => readGameReview(database.db, id)).toThrow()
  database.native.exec("UPDATE game_metadata SET headers_json = '[]'")
  expect(() => readGameMetadata(database.db, id)).toThrow('invalid')
  database.native.exec('DROP TABLE game_reviews')
  expect(() => readGameReview(database.db, id)).toThrow()
})

test.each([
  ['[Result "1-0"]\n1. e4 e5 1-0', '1-0', 'declared'],
  ['[Result "0-1"]\n1. e4 e5 0-1', '0-1', 'declared'],
  ['[Result "1/2-1/2"]\n1. e4 e5 1/2-1/2', '1/2-1/2', 'declared'],
  ['1. e4 e5 0-1', '0-1', 'declared'],
  ['[Result "1-0"]\n1. f3 e5 2. g4 Qh4# 1-0', '0-1', 'checkmate'],
  ['[Result "*"]\n1. f3 e5 2. g4 Qh4# *', '0-1', 'checkmate'],
])(
  'finished source %s rejects moves while rewound without touching redo or review',
  (pgn, result, reason) => {
    const id = commands.importPgn(pgn)
    const review = reviewFor(readBoard(database.db, id)!.moves)

    commands.saveGameReview(id, review)
    commands.setCursor(id, 0)

    const before = readBoard(database.db, id)
    const writes = database.native.prepare('SELECT total_changes() AS count').get()

    expect(before?.gameStatus).toEqual({ finished: true, result, reason })
    expect(readActiveBoard(database.db)?.gameStatus).toEqual(before?.gameStatus)
    expect(readBoardSummaries(database.db)[0].gameStatus).toEqual(before?.gameStatus)
    expect(readReviewGames(database.db)[0].gameStatus).toEqual(before?.gameStatus)
    expect(() => move(id, 'e2e4')).toThrow('This game is finished')
    expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(writes)
    expect(readBoard(database.db, id)).toEqual(before)
    expect(readGameReview(database.db, id)).toEqual(review)
  }
)

test.each(['[]', '{'])(
  'unreadable metadata %s blocks board resources and edits without writes',
  (json) => {
    const id = commands.importPgn(pgn)
    const board = readBoard(database.db, id)!

    database.native.prepare('UPDATE game_metadata SET headers_json = ?').run(json)

    const before = database.native.prepare('SELECT total_changes() AS count').get()

    for (const read of [
      readBoard,
      readActiveBoard,
      readBoardSummaries,
      readReviewGames,
      readSelectedReviewData,
    ]) {
      expect(() => read(database.db, id)).toThrow()
    }

    expect(() =>
      commands.playMove({ boardId: id, positionKey: positionKey(board), uci: 'g1f3' })
    ).toThrow()

    expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
  }
)

test('missing metadata table fails closed; absent metadata row is a valid manual game', () => {
  const id = commands.createBoard('Manual')
  const board = readBoard(database.db, id)!

  expect(board.gameStatus).toEqual({ finished: false, result: '*', reason: null })
  database.native.exec('DROP TABLE game_metadata')

  const before = database.native.prepare('SELECT total_changes() AS count').get()

  expect(() => readBoard(database.db, id)).toThrow()
  expect(() => readActiveBoard(database.db)).toThrow()
  expect(() => readSelectedReviewData(database.db, id)).toThrow()
  expect(() =>
    commands.playMove({ boardId: id, positionKey: positionKey(board), uci: 'e2e4' })
  ).toThrow()

  expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
})

test('selected review resource validates saved evidence and separates missing board from read failure', () => {
  const id = commands.importPgn(pgn)
  const review = reviewFor(readBoard(database.db, id)!.moves)

  commands.saveGameReview(id, review)
  commands.createBoard('Other')
  commands.setAnalysisProfile('deep')

  const before = database.native.prepare('SELECT total_changes() AS count').get()

  expect(readSelectedReviewData(database.db, id)).toMatchObject({
    boardId: id,
    board: { id, moves: review.sourceMoves },
    settings: { analysisProfile: 'deep' },
    metadata: { boardId: id, headers: { Result: '0-1' } },
    review,
  })

  expect(readSelectedReviewData(database.db, 'missing')).toMatchObject({
    boardId: 'missing',
    board: null,
    metadata: null,
    review: null,
  })

  expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
  database.native.prepare('UPDATE game_reviews SET review_json = ?').run('{')
  expect(() => readSelectedReviewData(database.db, id)).toThrow()
})

test('failed initial review save can retry without persisting partial evidence', () => {
  const id = commands.importPgn(pgn)
  const review = reviewFor(readBoard(database.db, id)!.moves)

  database.native.exec(`CREATE TRIGGER fail_review BEFORE INSERT ON game_reviews
    BEGIN SELECT RAISE(ABORT, 'disk failure'); END`)

  expect(() => commands.saveGameReview(id, review)).toThrow('disk failure')
  expect(readGameReview(database.db, id)).toBeNull()
  database.native.exec('DROP TRIGGER fail_review')
  expect(commands.saveGameReview(id, review)).toBe(true)
})

test('bundled migrations create the full schema and retry preserves saved data', async () => {
  expect(Object.keys(migrations.migrations)).toHaveLength(migrations.journal.entries.length)
  expect(
    database.native
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'")
      .all()
      .map((row) => row.name)
      .sort()
  ).toEqual([
    '__drizzle_migrations',
    'boards',
    'game_metadata',
    'game_reviews',
    'moves',
    'settings',
  ])

  const id = commands.importPgn(pgn, 'Saved', { whitePlayer: 'Calum', blackPlayer: 'Dean' })
  const review = reviewFor(readBoard(database.db, id)!.moves)

  commands.saveGameReview(id, review)

  const before = readSelectedReviewData(database.db, id)

  await migrate(database.db, migrations)
  await migrate(database.db, migrations)

  expect(readSelectedReviewData(database.db, id)).toEqual(before)
  expect(readActiveBoard(database.db)).toMatchObject({
    id,
    whitePlayer: 'Calum',
    blackPlayer: 'Dean',
  })
})

test('resignation preserves full-line review evidence and its existing statistics source', () => {
  const id = commands.createBoard('Manual')

  move(id, 'e2e4')
  move(id, 'e7e5')

  const review = reviewFor(readBoard(database.db, id)!.moves)

  commands.saveGameReview(id, review)

  const board = readBoard(database.db, id)!

  expect(
    commands.resignBoard({ boardId: id, positionKey: positionKey(board), resignedSide: 'white' })
  ).toBe(true)

  expect(readGameReview(database.db, id)).toEqual(review)
  expect(readSelectedReviewData(database.db, id)).toMatchObject({
    board: { moves: review.sourceMoves, gameStatus: { reason: 'resignation', result: '0-1' } },
    review,
  })

  expect(readReviewGames(database.db).find((game) => game.id === id)).toMatchObject({
    completed: true,
    imported: false,
    hasReview: true,
    moveCount: 2,
  })

  const count = database.native.prepare('SELECT total_changes() AS count').get()

  expect(commands.saveGameReview(id, review)).toBe(false)
  expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(count)
})
