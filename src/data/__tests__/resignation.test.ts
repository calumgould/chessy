import { migrate } from 'drizzle-orm/expo-sqlite/migrator'

import createCommands from '@/data/commands'
import {
  readActiveBoard,
  readBoard,
  readBoardSummaries,
  readGameMetadata,
  readReviewGames,
  readSettingsRow,
} from '@/data/queries'
import type { BoardOrientation, ResignInput } from '@/types/boards'
import { positionKey } from '@/utils/chess/board/position'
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

const input = (resignedSide: BoardOrientation = 'white'): ResignInput => {
  const board = readActiveBoard(database.db)!

  return { boardId: board.id, positionKey: positionKey(board), resignedSide }
}

const rows = () => ({
  boards: database.native.prepare('SELECT * FROM boards').all(),
  moves: database.native.prepare('SELECT * FROM moves').all(),
  settings: readSettingsRow(database.db),
  reviews: database.native.prepare('SELECT * FROM game_reviews').all(),
})

const writes = () => database.native.prepare('SELECT total_changes() AS count').get()

test.each([
  ['white', '0-1'],
  ['black', '1-0'],
] as const)(
  '%s can resign regardless of turn with no invented moves or preview changes',
  (side, result) => {
    const id = commands.createBoard('Saved')

    commands.updateBoardDetails(id, 'Saved', { whitePlayer: 'Alice', blackPlayer: 'Bob' })
    commands.playMove({ ...input(), uci: 'e2e4' })

    const before = rows()
    const status = { finished: true, result, reason: 'resignation' }

    expect(commands.resignBoard(input(side))).toBe(true)

    const after = rows()
    const { resigned_side, updated_at, ...boardAfter } = after.boards[0]
    const { resigned_side: previousSide, updated_at: previousAt, ...boardBefore } = before.boards[0]

    expect(previousSide).toBeNull()
    expect(resigned_side).toBe(side)
    expect(Number(updated_at)).toBeGreaterThan(Number(previousAt))
    expect(boardAfter).toEqual(boardBefore)
    expect(after.moves).toEqual(before.moves)
    expect(after.settings).toEqual(before.settings)
    expect(after.reviews).toEqual(before.reviews)
    expect(readBoard(database.db, id)).toMatchObject({
      cursor: 1,
      moves: ['e2e4'],
      gameStatus: status,
    })

    expect(readActiveBoard(database.db)?.gameStatus).toEqual(status)
    expect(readBoardSummaries(database.db)[0]).toMatchObject({
      completed: true,
      gameStatus: status,
    })

    expect(readReviewGames(database.db)[0]).toMatchObject({
      completed: true,
      imported: false,
      moveCount: 1,
      gameStatus: status,
    })

    expect(readGameMetadata(database.db, id)).toBeNull()

    const count = writes()

    expect(commands.resignBoard(input(side))).toBe(false)
    expect(() => commands.resignBoard(input(side === 'white' ? 'black' : 'white'))).toThrow(
      'finished'
    )

    expect(() => commands.playMove({ ...input(), uci: 'e7e5' })).toThrow('finished')
    expect(writes()).toEqual(count)
    commands.setCursor(id, 0)
    expect(() => commands.playMove({ ...input(), uci: 'd2d4' })).toThrow('finished')
    expect(readBoard(database.db, id)?.moves).toEqual(['e2e4'])
  }
)

test('rejects missing, inactive, stale history/cursor, rewound, invalid side and finished targets without writes', () => {
  const id = commands.createBoard('Main')
  const initial = input()

  commands.playMove({ ...initial, uci: 'e2e4' })

  const end = input()

  const reject = (value: ResignInput) => {
    const before = rows()
    const count = writes()

    expect(() => commands.resignBoard(value)).toThrow()
    expect(rows()).toEqual(before)
    expect(writes()).toEqual(count)
  }

  reject(initial)
  reject({ ...end, boardId: 'missing' })
  reject({ ...end, resignedSide: 'other' as BoardOrientation })
  commands.setCursor(id, 0)
  reject(end)
  reject(input())
  commands.playMove({ ...input(), uci: 'd2d4' })
  reject(end)
  commands.createBoard('Other')
  reject({ ...end, positionKey: positionKey(readBoard(database.db, id)!) })
  commands.activateBoard(id)

  const finished = commands.importPgn('1. e4 1-0')

  reject(input())
  expect(readBoard(database.db, finished)?.gameStatus.reason).toBe('declared')
})

test('failed resignation rolls back and the same confirmation can retry; zero-move lines stay empty', () => {
  const id = commands.createBoard('Empty')
  const confirmation = input('black')
  const before = rows()

  database.native.exec(`CREATE TRIGGER fail_resignation BEFORE UPDATE ON boards
    BEGIN SELECT RAISE(ABORT, 'disk full'); END`)

  expect(() => commands.resignBoard(confirmation)).toThrow('disk full')
  expect(rows()).toEqual(before)
  database.native.exec('DROP TRIGGER fail_resignation')
  expect(commands.resignBoard(confirmation)).toBe(true)
  expect(readBoard(database.db, id)).toMatchObject({
    cursor: 0,
    moves: [],
    gameStatus: { result: '1-0' },
  })
})

test('fresh baseline retry preserves players, history, cursor and unset resignation', async () => {
  const previous = createExpoClient()

  try {
    await migrate(previous.db, migrations)

    previous.native.exec(`INSERT INTO boards
      (id, name, white_player, black_player, cursor, created_at, updated_at, current_fen)
      VALUES ('saved', 'Saved', 'Alice', 'Bob', 0, 1, 1, 'preview');
      INSERT INTO moves VALUES ('saved', 1, 'e2e4');`)

    const before = previous.native.prepare('SELECT * FROM boards').get()

    await migrate(previous.db, migrations)
    expect(previous.native.prepare('SELECT * FROM boards').get()).toEqual({
      ...before,
      resigned_side: null,
    })

    expect(previous.native.prepare('SELECT * FROM moves').all()).toEqual([
      { board_id: 'saved', ply: 1, uci: 'e2e4' },
    ])

    expect(readBoard(previous.db, 'saved')).toMatchObject({
      whitePlayer: 'Alice',
      blackPlayer: 'Bob',
      cursor: 0,
      moves: ['e2e4'],
      gameStatus: { finished: false },
    })
  } finally {
    previous.native.close()
  }
})
