import { DEFAULT_POSITION } from 'chess.js'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'

import { defaultPreferences } from '@/constants/settings'
import { positionKey, replayMoves } from '@/utils/chess/position'
import { CommandError } from '@/utils/data/CommandError'

import migrations from '../../../drizzle/migrations'
import { createCommands } from '../commands'
import {
  readActiveBoard,
  readBoard,
  readBoardSummaries,
  readSettings,
  readSettingsRow,
} from '../queries'

import { createNodeDatabase } from './nodeDatabase'

let database: ReturnType<typeof createNodeDatabase>
let commands: ReturnType<typeof createCommands>

beforeEach(async () => {
  database = createNodeDatabase()
  await migrate(database.db, migrations)
  commands = createCommands(database.db)
})

afterEach(() => {
  database.native.close()
  jest.restoreAllMocks()
})

const active = () => {
  const board = readActiveBoard(database.db)

  if (!board) {
    throw new Error('Expected an active board')
  }

  return board
}

const move = (uci: string) => {
  const board = active()

  commands.playMove({ boardId: board.id, positionKey: positionKey(board), uci })
}

test('migrations are repeatable and fresh settings do not invent a board', async () => {
  await migrate(database.db, migrations)

  expect(readSettings(database.db)).toEqual(defaultPreferences)
  expect(readActiveBoard(database.db)).toBeNull()
  expect(readBoardSummaries(database.db)).toEqual([])
})

test('missing settings on an existing database remain an error after migration retry', async () => {
  commands.createBoard('Saved board')
  database.native.exec('DELETE FROM settings')

  await migrate(database.db, migrations)

  expect(() => readSettings(database.db)).toThrow('Database settings are missing')
  expect(() => readActiveBoard(database.db)).toThrow('Active board could not be loaded')
  expect(readBoardSummaries(database.db)).toHaveLength(1)
})

test('creation activates, summaries stay lean and ordering has a stable tie break', () => {
  jest.spyOn(Date, 'now').mockReturnValue(100)

  const first = commands.createBoard('  First  ')
  const second = commands.createBoard('Second')
  const summaries = readBoardSummaries(database.db)

  expect(summaries.map(board => board.id)).toEqual([first, second].sort())
  expect(summaries.find(board => board.id === first)).toMatchObject({
    name: 'First',
    orientation: 'white',
    cursor: 0,
    currentFen: DEFAULT_POSITION,
    lastMoveSan: null,
  })

  expect(summaries[0]).not.toHaveProperty('moves')
  expect(active().id).toBe(second)
  expect(() => commands.createBoard('  ')).toThrow(CommandError)
})

test('cursor preserves redo and branching truncates only the selected board with matching previews', () => {
  const other = commands.createBoard('Other')
  const id = commands.createBoard('Main')

  move('e2e4')
  move('e7e5')
  move('g1f3')
  commands.setCursor(id, 1)

  expect(active().moves).toEqual(['e2e4', 'e7e5', 'g1f3'])
  expect(readBoardSummaries(database.db).find(board => board.id === id)).toMatchObject({
    cursor: 1,
    currentFen: replayMoves(['e2e4']).fen(),
    lastMoveSan: 'e4',
  })

  commands.setCursor(id, 3)
  expect(active().cursor).toBe(3)
  commands.setCursor(id, 1)
  move('c7c5')

  expect(active().moves).toEqual(['e2e4', 'c7c5'])
  expect(readBoard(database.db, other)?.moves).toEqual([])
  expect(readBoardSummaries(database.db).find(board => board.id === id)).toMatchObject({
    currentFen: replayMoves(['e2e4', 'c7c5']).fen(),
    lastMoveSan: 'c5',
  })
})

test('completion follows the saved history end and prevents branching from earlier history', () => {
  const id = commands.createBoard('Finished')

  for (const uci of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) {
    move(uci)
  }

  expect(readBoardSummaries(database.db)[0]).toMatchObject({ id, completed: true })
  commands.setCursor(id, 0)
  expect(readBoardSummaries(database.db)[0]).toMatchObject({
    id,
    currentFen: DEFAULT_POSITION,
    completed: true,
  })

  const before = active()
  const writes = database.native.prepare('SELECT total_changes() AS count').get()

  expect(() => move('e2e4')).toThrow('This game is finished')
  expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(writes)
  expect(active()).toEqual(before)
  expect(active().moves).toEqual(['f2f3', 'e7e5', 'g2g4', 'd8h4'])
})

test('moves reject stale visible history, stale cursor, inactive boards and illegal promotion', () => {
  const id = commands.createBoard('Main')
  const initial = active()
  const stale = { boardId: id, positionKey: positionKey(initial), uci: 'd2d4' }

  move('e2e4')
  expect(() => commands.playMove(stale)).toThrow(expect.objectContaining({ code: 'stale' }))

  const afterMove = { boardId: id, positionKey: positionKey(active()), uci: 'e7e5' }

  commands.setCursor(id, 0)
  expect(() => commands.playMove(afterMove)).toThrow(expect.objectContaining({ code: 'stale' }))
  move('d2d4')
  expect(() => commands.playMove(afterMove)).toThrow(expect.objectContaining({ code: 'stale' }))
  commands.createBoard('Other')
  expect(() => commands.playMove(stale)).toThrow(expect.objectContaining({ code: 'stale' }))
  commands.activateBoard(id)
  expect(() => move('e7e5q')).toThrow(expect.objectContaining({ code: 'invalid' }))
  expect(readBoard(database.db, id)?.moves).toEqual(['d2d4'])
})

test('legal underpromotion remains authoritative UCI history', () => {
  commands.createBoard('Promotion')

  for (const uci of ['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2', 'b7a8n']) {
    move(uci)
  }

  expect(active().moves.at(-1)).toBe('b7a8n')
  expect(replayMoves(active().moves).get('a8')?.type).toBe('n')
})

test('rename, orientation, preferences and cursor no-ops perform no row writes', () => {
  const id = commands.createBoard('Main')
  const before = database.native.prepare('SELECT total_changes() AS count').get()

  expect(commands.renameBoard(id, ' Main ')).toBe(false)
  expect(commands.activateBoard(id)).toBe(false)
  expect(commands.setOrientation(id, 'white')).toBe(false)
  expect(commands.setCursor(id, 0)).toBe(false)
  expect(commands.setAnalysisProfile('standard')).toBe(false)
  expect(commands.setShowSuggestionArrow(true)).toBe(false)
  expect(commands.deleteBoard('missing')).toBe(false)
  expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)

  const previous = active().updatedAt

  jest.spyOn(Date, 'now').mockReturnValue(previous - 10)
  commands.renameBoard(id, 'Renamed')
  commands.setOrientation(id, 'black')
  commands.setAnalysisProfile('deep')
  commands.setShowSuggestionArrow(false)

  expect(active()).toMatchObject({ name: 'Renamed', orientation: 'black', updatedAt: previous + 2 })
  expect(readSettings(database.db)).toEqual({ analysisProfile: 'deep', showSuggestionArrow: false })
})

test('deletion cascades moves, keeps nonactive selection and falls back to first remaining', () => {
  const first = commands.createBoard('First')

  move('e2e4')

  const second = commands.createBoard('Second')

  move('d2d4')

  const third = commands.createBoard('Third')

  commands.deleteBoard(second)
  expect(active().id).toBe(third)
  commands.deleteBoard(third)
  expect(active().id).toBe(first)
  commands.deleteBoard(first)
  expect(readActiveBoard(database.db)).toBeNull()
  expect(readSettingsRow(database.db).activeBoardId).toBeNull()
  expect(database.native.prepare('SELECT * FROM moves').all()).toEqual([])
  expect(readSettings(database.db)).toEqual(defaultPreferences)
})

test('write failure after redo deletion and insertion rolls back history, cursor and previews', () => {
  const id = commands.createBoard('Main')

  move('e2e4')
  move('e7e5')
  commands.setCursor(id, 1)

  const before = active()
  const preview = readBoardSummaries(database.db)

  database.native.exec(`CREATE TRIGGER fail_board_update BEFORE UPDATE ON boards
    BEGIN SELECT RAISE(ABORT, 'disk failure'); END`)

  expect(() => move('c7c5')).toThrow('disk failure')
  expect(active()).toEqual(before)
  expect(readBoardSummaries(database.db)).toEqual(preview)
  database.native.exec('DROP TRIGGER fail_board_update')
  move('c7c5')
  expect(active().moves).toEqual(['e2e4', 'c7c5'])
})

test('failed activation during create and failed delete leave selection and rows unchanged', () => {
  const first = commands.createBoard('First')
  const before = readBoardSummaries(database.db)

  database.native.exec(`CREATE TRIGGER fail_settings BEFORE UPDATE ON settings
    BEGIN SELECT RAISE(ABORT, 'disk failure'); END`)

  expect(() => commands.createBoard('Second')).toThrow('disk failure')
  expect(() => commands.deleteBoard(first)).toThrow('disk failure')
  expect(readBoardSummaries(database.db)).toEqual(before)
  expect(active().id).toBe(first)
  expect(() => commands.setAnalysisProfile('deep')).toThrow('disk failure')
  expect(readSettings(database.db)).toEqual(defaultPreferences)
})

test('read errors and broken histories throw instead of becoming an empty library', () => {
  expect(() => commands.activateBoard('missing')).toThrow(CommandError)
  commands.createBoard('Main')
  database.native.exec("INSERT INTO moves SELECT id, 2, 'e2e4' FROM boards")
  expect(() => readActiveBoard(database.db)).toThrow('Board history is incomplete')
  database.native.exec('DROP TABLE settings')
  expect(() => readSettings(database.db)).toThrow()
  expect(() => readActiveBoard(database.db)).toThrow()
})
