import { migrate } from 'drizzle-orm/expo-sqlite/migrator'

import createCommands from '@/data/commands'
import {
  readActiveBoard,
  readBoard,
  readBoardSummaries,
  readReviewGames,
  readSelectedReviewData,
} from '@/data/queries'
import type { CheckmateConfirmationInput } from '@/types/boards'
import { positionKey, replayMoves } from '@/utils/chess/board/position'
import { isGameCompleted } from '@/utils/chess/board/status'
import createExpoClient from '@testing/utils/expoClient'

import migrations from '../../../drizzle/migrations'

const mate = ['f2f3', 'e7e5', 'g2g4', 'd8h4']
const stalemate = [
  'e2e3',
  'a7a5',
  'd1h5',
  'a8a6',
  'h5a5',
  'h7h5',
  'a5c7',
  'a6h6',
  'h2h4',
  'f7f6',
  'c7d7',
  'e8f7',
  'd7b7',
  'd8d3',
  'b7b8',
  'd3h7',
  'b8c8',
  'f7g6',
  'c8e6',
]
let database: ReturnType<typeof createExpoClient>
let commands: ReturnType<typeof createCommands>

beforeEach(async () => {
  database = createExpoClient()
  await migrate(database.db, migrations)
  commands = createCommands(database.db)
})

afterEach(() => database.native.close())

const input = (): CheckmateConfirmationInput => {
  const board = readActiveBoard(database.db)!

  return { boardId: board.id, positionKey: positionKey(board) }
}

const play = (moves: string[]) => {
  for (const uci of moves) {
    commands.playMove({ ...input(), uci })
  }
}

const snapshot = () =>
  ['boards', 'moves', 'settings', 'game_metadata', 'game_reviews'].map((table) =>
    database.native.prepare(`SELECT * FROM ${table}`).all()
  )
const writes = () => database.native.prepare('SELECT total_changes() AS count').get()

test('local mate stays legally terminal but editable until its full final line is confirmed', () => {
  const id = commands.createBoard('Local')

  play(mate)
  expect(readActiveBoard(database.db)).toMatchObject({
    completed: false,
    gameStatus: { finished: true, reason: 'checkmate', result: '0-1' },
  })
  expect(isGameCompleted(readActiveBoard(database.db)!)).toBe(false)
  expect(readBoardSummaries(database.db)[0].completed).toBe(false)
  expect(readReviewGames(database.db)).toEqual([])
  expect(() => commands.playMove({ ...input(), uci: 'e2e4' })).toThrow('not legal')
  expect(() => commands.resignBoard({ ...input(), resignedSide: 'white' })).toThrow('finished')
  commands.setCursor(id, 2)
  expect(readBoard(database.db, id)?.moves).toEqual(mate)
  play(['b1c3'])
  expect(readBoard(database.db, id)).toMatchObject({
    moves: ['f2f3', 'e7e5', 'b1c3'],
    completed: false,
    gameStatus: { finished: false },
  })
  commands.setCursor(id, 2)
  play(mate.slice(2))

  const before = snapshot()

  expect(commands.confirmCheckmate(input())).toBe(true)
  expect(readBoard(database.db, id)).toMatchObject({ completed: true, moves: mate, cursor: 4 })
  expect(readSelectedReviewData(database.db, id).board?.completed).toBe(true)
  expect(readBoardSummaries(database.db)[0].completed).toBe(true)
  expect(readReviewGames(database.db)[0]).toMatchObject({ id, completed: true, imported: false })
  expect(snapshot().slice(1)).toEqual(before.slice(1))

  const count = writes()

  expect(commands.confirmCheckmate(input())).toBe(false)
  expect(writes()).toEqual(count)
  commands.setCursor(id, 2)
  expect(() => commands.playMove({ ...input(), uci: 'b1c3' })).toThrow('finished')
  expect(readBoard(database.db, id)?.moves).toEqual(mate)
})

test('confirmation rejects nonmate, missing, inactive, stale and rewound owners without writes', () => {
  const id = commands.createBoard('Local')
  const initial = input()
  const reject = (confirmation: CheckmateConfirmationInput) => {
    const before = snapshot()
    const count = writes()

    expect(() => commands.confirmCheckmate(confirmation)).toThrow()
    expect(snapshot()).toEqual(before)
    expect(writes()).toEqual(count)
  }

  reject(initial)
  play(mate)

  const final = input()

  reject(initial)
  reject({ ...final, boardId: 'missing' })
  commands.setCursor(id, 0)
  reject(final)
  reject(input())
  commands.setCursor(id, 4)
  commands.createBoard('Other')
  reject(final)
  commands.activateBoard(id)
  commands.setCursor(id, 2)
  play(['b1c3'])
  reject(final)
  reject(input())
})

test('failed confirmation rolls back every row and the same final owner can retry', () => {
  commands.createBoard('Local')
  play(mate)

  const confirmation = input()
  const before = snapshot()

  database.native.exec(`CREATE TRIGGER fail_confirmation BEFORE UPDATE ON boards
    BEGIN SELECT RAISE(ABORT, 'disk full'); END`)
  expect(() => commands.confirmCheckmate(confirmation)).toThrow('disk full')
  expect(snapshot()).toEqual(before)
  expect(readActiveBoard(database.db)?.completed).toBe(false)
  database.native.exec('DROP TRIGGER fail_confirmation')
  expect(commands.confirmCheckmate(confirmation)).toBe(true)
})

test('imports, resignations and terminal draws keep automatic completion and remain locked', () => {
  for (const pgn of ['1. f3 e5 2. g4 Qh4# *', '1. e4 1-0', '1. e4 0-1', '1. e4 1/2-1/2']) {
    const id = commands.importPgn(pgn)

    expect(readActiveBoard(database.db)?.completed).toBe(true)
    expect(() => commands.confirmCheckmate(input())).toThrow()
    commands.setCursor(id, 0)
    expect(() => commands.playMove({ ...input(), uci: 'd2d4' })).toThrow('finished')
  }

  const resigned = commands.createBoard('Resigned')

  commands.resignBoard({ ...input(), resignedSide: 'black' })
  expect(readBoard(database.db, resigned)?.completed).toBe(true)
  expect(() => commands.playMove({ ...input(), uci: 'e2e4' })).toThrow('finished')

  const drawn = commands.createBoard('Drawn')

  play(stalemate)
  expect(readBoard(database.db, drawn)).toMatchObject({
    completed: true,
    gameStatus: { reason: 'stalemate' },
  })
  commands.setCursor(drawn, 0)
  expect(() => commands.playMove({ ...input(), uci: 'e2e4' })).toThrow('finished')
})

test('upgrade leaves existing local mates unconfirmed, imports complete, and all saved rows intact', async () => {
  const previous = createExpoClient()

  try {
    await migrate(previous.db, {
      ...migrations,
      journal: { ...migrations.journal, entries: migrations.journal.entries.slice(0, 1) },
    })

    for (const id of ['local', 'imported']) {
      previous.native
        .prepare(
          `INSERT INTO boards
        (id, name, cursor, created_at, updated_at, current_fen, last_move_san)
        VALUES (?, ?, 2, 1, 1, ?, 'e5')`
        )
        .run(id, id, replayMoves(mate.slice(0, 2)).fen())

      for (const [index, uci] of mate.entries()) {
        previous.native.prepare('INSERT INTO moves VALUES (?, ?, ?)').run(id, index + 1, uci)
      }
    }

    previous.native.exec(`INSERT INTO game_metadata VALUES ('imported', 1, '{"Result":"*"}');
      INSERT INTO game_reviews VALUES ('local', 'retained review evidence');
      UPDATE settings SET active_board_id = 'local';`)
    const before = ['boards', 'moves', 'settings', 'game_metadata', 'game_reviews'].map((table) =>
      previous.native.prepare(`SELECT * FROM ${table}`).all()
    )

    await migrate(previous.db, migrations)
    await migrate(previous.db, migrations)
    const after = ['boards', 'moves', 'settings', 'game_metadata', 'game_reviews'].map((table) =>
      previous.native.prepare(`SELECT * FROM ${table}`).all()
    )

    expect(after[0]).toEqual(before[0].map((row) => ({ ...row, checkmate_confirmed: 0 })))
    expect(after.slice(1)).toEqual(before.slice(1))
    expect(readBoard(previous.db, 'local')).toMatchObject({
      completed: false,
      cursor: 2,
      moves: mate,
    })
    expect(readBoard(previous.db, 'imported')).toMatchObject({
      completed: true,
      cursor: 2,
      moves: mate,
    })
    expect(readBoardSummaries(previous.db).find((board) => board.id === 'local')?.completed).toBe(
      false
    )
    expect(readReviewGames(previous.db).map((board) => board.id)).toEqual(['imported'])
  } finally {
    previous.native.close()
  }
})
