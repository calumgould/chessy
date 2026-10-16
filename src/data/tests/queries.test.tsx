import { act, cleanup, renderHook } from '@testing-library/react-native'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'
import type { DatabaseChangeEvent } from 'expo-sqlite'
import type { ReactNode } from 'react'

import { DatabaseProvider } from '@/contexts/DatabaseContext'
import { useActiveBoard } from '@/hooks/data/useActiveBoard'
import { useBoardSummaries } from '@/hooks/data/useBoardSummaries'
import { useDatabaseMutation } from '@/hooks/data/useDatabaseMutation'
import { useDatabaseQuery } from '@/hooks/data/useDatabaseQuery'
import { useDatabaseStartup } from '@/hooks/data/useDatabaseStartup'
import { useSettings } from '@/hooks/data/useSettings'
import type { ChessConnection } from '@/types/database'
import { positionKey } from '@/utils/chess/position'

import migrations from '../../../drizzle/migrations'
import { createCommands } from '../commands'
import { readActiveBoard } from '../queries'
import { openChessDatabase } from '../startup'

import { createNodeDatabase } from './nodeDatabase'

const mockListeners = new Set<(event: DatabaseChangeEvent) => void>()

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: DatabaseChangeEvent) => void) => {
    mockListeners.add(listener)

    return { remove: () => mockListeners.delete(listener) }
  },
}))

jest.mock('../startup', () => ({ openChessDatabase: jest.fn() }))

let database: ReturnType<typeof createNodeDatabase>
let commands: ReturnType<typeof createCommands>
let connection: ChessConnection

beforeEach(async () => {
  jest.clearAllMocks()
  database = createNodeDatabase()
  await migrate(database.db, migrations)
  commands = createCommands(database.db)
  connection = {
    db: database.db,
    databasePath: '/private/var/mobile/SQLite/chessy-relational.db',
    close: () => database.native.close(),
  }
})

afterEach(async () => {
  await cleanup()
  connection.close()
  mockListeners.clear()
})

const wrapper = ({ children }: { children: ReactNode }) => (
  <DatabaseProvider connection={connection}>{children}</DatabaseProvider>
)

const notify = (tableName: string, databaseFilePath = connection.databasePath) => {
  for (const listener of mockListeners) {
    listener({ tableName, databaseFilePath, databaseName: 'main', rowId: 1 })
  }
}

test('startup failure blocks the database and offers retry without resetting it', async () => {
  const opened = { ...connection, close: jest.fn() }

  jest
    .mocked(openChessDatabase)
    .mockRejectedValueOnce(new Error('Cannot read database'))
    .mockResolvedValueOnce(opened)

  const { result, unmount } = await renderHook(() => useDatabaseStartup())

  expect(result.current.status).toBe('error')
  expect(result.current.data).toBeUndefined()
  expect(result.current.error?.message).toBe('Cannot read database')

  await act(() => result.current.retry())

  expect(result.current.status).toBe('ready')
  expect(result.current.data).toBe(opened)
  await unmount()
  expect(opened.close).toHaveBeenCalledTimes(1)
})

test('active snapshot follows board and selection changes without mixing board histories', async () => {
  const first = commands.createBoard('First')
  const { result } = await renderHook(() => useActiveBoard(), { wrapper })

  expect(result.current.status).toBe('ready')
  expect(result.current.data?.id).toBe(first)

  await act(() => {
    const board = result.current.data!

    commands.playMove({ boardId: first, positionKey: positionKey(board), uci: 'e2e4' })
    notify('boards')
  })

  expect(result.current.data?.moves).toEqual(['e2e4'])

  let second: string

  await act(() => {
    second = commands.createBoard('Second')
    notify('settings')
  })

  expect(result.current.data).toMatchObject({ id: second!, cursor: 0, moves: [] })

  await act(() => {
    commands.activateBoard(first)
    notify('settings')
  })

  expect(result.current.data).toMatchObject({ id: first, cursor: 1, moves: ['e2e4'] })
})

test('summaries ignore unrelated tables and databases, but settings follow their own writes', async () => {
  commands.createBoard('First')

  const { result } = await renderHook(
    () => ({ summaries: useBoardSummaries(), settings: useSettings() }),
    { wrapper }
  )
  const original = result.current.summaries.data

  await act(() => {
    commands.setAnalysisProfile('deep')
    notify('settings')
    notify('boards', '/private/var/mobile/other/SQLite/chessy-relational.db')
  })

  expect(result.current.settings.data?.analysisProfile).toBe('deep')
  expect(result.current.summaries.data).toBe(original)
})

test('mounted snapshots follow moves, cursor changes and inactive, active and final deletion', async () => {
  const first = commands.createBoard('First')
  const inactive = commands.createBoard('Inactive')
  const active = commands.createBoard('Active')
  const { result } = await renderHook(
    () => ({ board: useActiveBoard(), summaries: useBoardSummaries() }),
    { wrapper }
  )

  await act(() => {
    commands.playMove({
      boardId: active,
      positionKey: positionKey(result.current.board.data!),
      uci: 'e2e4',
    })

    notify('moves')
    notify('boards')
  })

  expect(result.current.board.data).toMatchObject({ id: active, cursor: 1, moves: ['e2e4'] })
  expect(result.current.summaries.data?.find(board => board.id === active)?.cursor).toBe(1)

  await act(() => {
    commands.setCursor(active, 0)
    notify('boards')
  })

  expect(result.current.board.data?.cursor).toBe(0)
  expect(result.current.summaries.data?.find(board => board.id === active)?.cursor).toBe(0)

  await act(() => {
    commands.deleteBoard(inactive)
    notify('boards')
  })

  expect(result.current.board.data?.id).toBe(active)
  expect(result.current.summaries.data?.map(board => board.id)).not.toContain(inactive)

  await act(() => {
    commands.deleteBoard(active)
    notify('settings')
    notify('moves')
    notify('boards')
  })

  expect(result.current.board.data).toMatchObject({ id: first, cursor: 0, moves: [] })
  expect(result.current.summaries.data?.map(board => board.id)).toEqual([first])

  await act(() => {
    commands.deleteBoard(first)
    notify('settings')
    notify('boards')
  })

  expect(result.current.board.data).toBeNull()
  expect(result.current.summaries.data).toEqual([])
})

test('bursts coalesce after the write, and listeners stop after unmount', async () => {
  const id = commands.createBoard('First')
  const read = jest.fn(readActiveBoard)
  const tables = ['settings', 'boards', 'moves']
  const { result, unmount } = await renderHook(() => useDatabaseQuery(read, tables), { wrapper })

  expect(read).toHaveBeenCalledTimes(1)
  await act(() => {
    commands.renameBoard(id, 'Renamed')
    notify('settings')
    notify('boards')
    notify('moves')
    expect(read).toHaveBeenCalledTimes(1)
  })

  expect(read).toHaveBeenCalledTimes(2)
  expect(result.current.data?.name).toBe('Renamed')

  await unmount()
  await act(() => notify('boards'))
  expect(mockListeners.size).toBe(0)
  expect(read).toHaveBeenCalledTimes(2)
})

test('a query failure is not empty data, and explicit retry clears the failure', async () => {
  const id = commands.createBoard('First')
  const { result } = await renderHook(() => useActiveBoard(), { wrapper })

  await act(() => {
    database.native.exec("INSERT INTO moves SELECT id, 2, 'e2e4' FROM boards")
    notify('moves')
  })

  expect(result.current.status).toBe('error')
  expect(result.current.data).toBeUndefined()
  expect(result.current.error?.message).toBe('Board history is incomplete')

  await act(() => {
    database.native.exec('DELETE FROM moves')
    result.current.retry()
  })

  expect(result.current.status).toBe('ready')
  expect(result.current.error).toBeNull()
  expect(result.current.data).toMatchObject({ id, moves: [] })
})

test('precommit notifications do not expose changes from a failed transaction; mutation retry is explicit', async () => {
  const id = commands.createBoard('First')
  const { result } = await renderHook(
    () => ({ board: useActiveBoard(), mutation: useDatabaseMutation() }),
    { wrapper }
  )

  database.native.function('notify_board', () => {
    notify('boards')

    return null
  })

  database.native.exec(`CREATE TRIGGER fail_board AFTER UPDATE ON boards
    BEGIN SELECT notify_board(); SELECT RAISE(ABORT, 'disk failure'); END`)

  await act(() => {
    const outcome = result.current.mutation.run(() => commands.renameBoard(id, 'Changed'))

    expect(outcome.ok).toBe(false)
  })

  expect(result.current.board.data?.name).toBe('First')
  expect(result.current.mutation.error).toContain('last saved position is unchanged')
  database.native.exec('DROP TRIGGER fail_board')

  await act(() => {
    expect(result.current.mutation.run(() => commands.renameBoard(id, 'Changed')).ok).toBe(true)
    notify('boards')
  })

  expect(result.current.board.data?.name).toBe('Changed')
  expect(result.current.mutation.error).toBeNull()
})
