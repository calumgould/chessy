import { act, cleanup, renderHook } from '@testing-library/react-native'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'
import type { DatabaseChangeEvent } from 'expo-sqlite'
import type { ReactNode } from 'react'

import DatabaseProvider from '@/contexts/DatabaseProvider'
import createCommands from '@/data/commands'
import { readActiveBoard } from '@/data/queries'
import openChessDatabase from '@/data/startup'
import useActiveBoard from '@/hooks/data/useActiveBoard'
import useBoardSummaries from '@/hooks/data/useBoardSummaries'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useDatabaseQuery from '@/hooks/data/useDatabaseQuery'
import useDatabaseStartup from '@/hooks/data/useDatabaseStartup'
import useReviewGames from '@/hooks/data/useReviewGames'
import useSelectedReviewData from '@/hooks/data/useSelectedReviewData'
import useSettings from '@/hooks/data/useSettings'
import type { ChessConnection } from '@/types/database'
import { positionKey } from '@/utils/chess/board/position'
import createExpoClient from '@testing/utils/expoClient'

import migrations from '../../../drizzle/migrations'

const mockScheduled: { work: () => void; cancel: jest.Mock }[] = []

jest.mock('@/utils/scheduleAfterPaint', () => ({
  __esModule: true,
  default: (work: () => void) => {
    const cancel = jest.fn()
    mockScheduled.push({ work, cancel })

    return cancel
  },
}))

const finishScheduled = async () => {
  while (mockScheduled.length) {
    const task = mockScheduled.shift()!
    await act(() => task.work())
  }
}

const mockListeners = new Set<(event: DatabaseChangeEvent) => void>()

jest.mock('expo-sqlite', () => ({
  addDatabaseChangeListener: (listener: (event: DatabaseChangeEvent) => void) => {
    mockListeners.add(listener)

    return { remove: () => mockListeners.delete(listener) }
  },
}))

jest.mock('@/data/startup', () => ({ __esModule: true, default: jest.fn() }))

let database: ReturnType<typeof createExpoClient>
let commands: ReturnType<typeof createCommands>
let connection: ChessConnection

beforeEach(async () => {
  jest.clearAllMocks()
  mockScheduled.length = 0
  database = createExpoClient()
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
  expect(result.current.summaries.data?.find((board) => board.id === active)?.cursor).toBe(1)

  await act(() => {
    commands.setCursor(active, 0)
    notify('boards')
  })

  expect(result.current.board.data?.cursor).toBe(0)
  expect(result.current.summaries.data?.find((board) => board.id === active)?.cursor).toBe(0)

  await act(() => {
    commands.deleteBoard(inactive)
    notify('boards')
  })

  expect(result.current.board.data?.id).toBe(active)
  expect(result.current.summaries.data?.map((board) => board.id)).not.toContain(inactive)

  await act(() => {
    commands.deleteBoard(active)
    notify('settings')
    notify('moves')
    notify('boards')
  })

  expect(result.current.board.data).toMatchObject({ id: first, cursor: 0, moves: [] })
  expect(result.current.summaries.data?.map((board) => board.id)).toEqual([first])

  await act(() => {
    commands.deleteBoard(first)
    notify('settings')
    notify('boards')
  })

  expect(result.current.board.data).toBeNull()
  expect(result.current.summaries.data).toEqual([])
})

test('review games observe only their database and all four owning tables, with read retry', async () => {
  const id = commands.importPgn('1. e4 *')
  const { result } = await renderHook(() => useReviewGames(), { wrapper })
  const original = result.current.data

  expect(original?.map((game) => game.id)).toEqual([id])
  await act(() => {
    commands.setAnalysisProfile('deep')
    notify('settings')
    notify('boards', '/other/database')
  })

  expect(result.current.data).toBe(original)

  await act(() => {
    commands.renameBoard(id, 'Renamed')
    notify('boards')
  })

  expect(result.current.data?.[0].name).toBe('Renamed')
  await act(() => {
    database.native.prepare('INSERT INTO game_reviews VALUES (?, ?)').run(id, '{')
    notify('game_reviews')
  })

  expect(result.current.data?.[0].hasReview).toBe(true)
  await act(() => {
    commands.playMove({
      boardId: id,
      positionKey: positionKey(readActiveBoard(database.db)!),
      uci: 'e7e5',
    })

    notify('moves')
  })

  expect(result.current.data?.[0]).toMatchObject({ moveCount: 2, hasReview: false })
  await act(() => {
    database.native.exec('DELETE FROM game_metadata')
    notify('game_metadata')
  })

  expect(result.current.data).toEqual([])
  await act(() => {
    database.native.prepare('INSERT INTO moves VALUES (?, 4, ?)').run(id, 'g1f3')
    notify('moves')
  })

  expect(result.current.status).toBe('error')
  expect(result.current.data).toBeUndefined()
  await act(() => {
    database.native.prepare('DELETE FROM moves WHERE board_id = ? AND ply = 4').run(id)
    result.current.retry()
  })

  expect(result.current.status).toBe('ready')
  expect(result.current.data).toEqual([])
})

test('one selected review snapshot gates board identity, watches every resource and keeps errors distinct from absence', async () => {
  const first = commands.importPgn('[White "First"]\n1. e4 1-0')
  const second = commands.importPgn('[White "Second"]\n1. d4 *')
  const seen: { requested: string; loaded: string | undefined }[] = []
  const { result, rerender } = await renderHook(
    ({ boardId }: { boardId: string }) => {
      const resource = useSelectedReviewData(boardId)

      seen.push({ requested: boardId, loaded: resource.data?.board?.id })

      return resource
    },
    { wrapper, initialProps: { boardId: first } }
  )

  await finishScheduled()
  expect(result.current.data).toMatchObject({
    boardId: first,
    board: { id: first, gameStatus: { finished: true } },
    metadata: { headers: { White: 'First' } },
    review: null,
  })

  await rerender({ boardId: second })
  await finishScheduled()
  expect(seen.some((item) => item.requested === second && item.loaded === first)).toBe(false)

  const snapshot = result.current.data

  await rerender({ boardId: second })
  await finishScheduled()
  expect(result.current.data).toBe(snapshot)
  await act(() => {
    commands.activateBoard(first)
    commands.setAnalysisProfile('deep')
    notify('settings')
  })
  await finishScheduled()

  expect(result.current.data).toMatchObject({
    boardId: second,
    board: { id: second },
    settings: { analysisProfile: 'deep' },
  })

  await act(() => {
    commands.renameBoard(second, 'Renamed')
    notify('boards')
  })
  await finishScheduled()

  expect(result.current.data?.board?.name).toBe('Renamed')
  await act(() => {
    commands.activateBoard(second)
    commands.playMove({
      boardId: second,
      positionKey: positionKey(result.current.data!.board!),
      uci: 'd7d5',
    })

    notify('moves')
  })
  await finishScheduled()

  expect(result.current.data?.board?.moves).toEqual(['d2d4', 'd7d5'])
  await act(() => {
    commands.setCursor(second, 0)
    notify('boards')
  })
  await finishScheduled()

  expect(result.current.data?.board).toMatchObject({ cursor: 0, moves: ['d2d4', 'd7d5'] })
  await act(() => {
    database.native.prepare('DELETE FROM moves WHERE board_id = ? AND ply = 1').run(second)
    notify('moves')
  })
  await finishScheduled()

  expect(result.current.status).toBe('error')
  expect(result.current.data).toBeUndefined()
  expect(result.current.error?.message).toBe('Board history is incomplete')
  await act(() => {
    database.native.prepare('INSERT INTO moves VALUES (?, 1, ?)').run(second, 'd2d4')
    result.current.retry()
  })
  await finishScheduled()

  expect(result.current.status).toBe('ready')
  expect(result.current.data?.board).toMatchObject({ cursor: 0, moves: ['d2d4', 'd7d5'] })
  await act(() => {
    database.native
      .prepare('UPDATE game_metadata SET headers_json = ? WHERE board_id = ?')
      .run('{', second)

    notify('game_metadata')
  })
  await finishScheduled()

  expect(result.current.status).toBe('error')
  expect(result.current.data).toBeUndefined()
  await act(() => {
    database.native
      .prepare('UPDATE game_metadata SET headers_json = ? WHERE board_id = ?')
      .run('{}', second)

    result.current.retry()
  })
  await finishScheduled()

  expect(result.current.status).toBe('ready')
  await act(() => {
    database.native.prepare('INSERT INTO game_reviews VALUES (?, ?)').run(second, '')
    notify('game_reviews')
  })
  await finishScheduled()

  expect(result.current.status).toBe('error')
  expect(result.current.data).toBeUndefined()
  await act(() => {
    database.native.prepare('DELETE FROM game_reviews WHERE board_id = ?').run(second)
    result.current.retry()
  })
  await finishScheduled()

  expect(result.current.status).toBe('ready')
  expect(result.current.data?.review).toBeNull()
  await act(() => {
    commands.deleteBoard(second)
    notify('boards')
  })
  await finishScheduled()

  expect(result.current.status).toBe('ready')
  expect(result.current.data).toMatchObject({
    boardId: second,
    board: null,
    metadata: null,
    review: null,
  })
  await finishScheduled()

  expect(readActiveBoard(database.db)?.id).toBe(first)
})

test('active board and summaries react to committed result metadata and fail closed on malformed metadata', async () => {
  const id = commands.importPgn('1. e4 *')
  const { result } = await renderHook(
    () => ({ active: useActiveBoard(), summaries: useBoardSummaries() }),
    { wrapper }
  )

  expect(result.current.active.data?.gameStatus.finished).toBe(false)
  await act(() => {
    database.native
      .prepare('UPDATE game_metadata SET headers_json = ? WHERE board_id = ?')
      .run('{"Result":"1-0"}', id)

    notify('game_metadata')
  })

  expect(result.current.active.data?.gameStatus).toEqual({
    finished: true,
    result: '1-0',
    reason: 'declared',
  })

  expect(result.current.summaries.data?.[0].completed).toBe(true)
  await act(() => {
    database.native
      .prepare('UPDATE game_metadata SET headers_json = ? WHERE board_id = ?')
      .run('[]', id)

    notify('game_metadata')
  })

  expect(result.current.active.status).toBe('error')
  expect(result.current.active.data).toBeUndefined()
  expect(result.current.summaries.status).toBe('error')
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

test('unreadable feedback settings expose no opt-ins and retry reads the committed opt-outs', async () => {
  commands.setMoveFeedback('moveSounds', false)
  commands.setMoveFeedback('moveHaptics', false)

  const { result } = await renderHook(() => useSettings(), { wrapper })

  expect(result.current.data).toMatchObject({ moveSounds: false, moveHaptics: false })
  database.native.exec('ALTER TABLE settings RENAME TO unavailable_settings')
  await act(() => notify('settings'))
  expect(result.current.status).toBe('error')
  expect(result.current.data).toBeUndefined()
  database.native.exec('ALTER TABLE unavailable_settings RENAME TO settings')

  const before = database.native.prepare('SELECT total_changes() AS count').get()

  await act(() => result.current.retry())
  expect(result.current.status).toBe('ready')
  expect(result.current.data).toMatchObject({ moveSounds: false, moveHaptics: false })
  expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
})

test('deferred query reads after paint and rejects interrupted snapshot generations', async () => {
  let value = 1
  const read = jest.fn(() => value)
  const prepare = function* (snapshot: number) {
    yield
    yield

    return snapshot
  }

  const tables = ['boards']
  let now = 0
  jest.spyOn(performance, 'now').mockImplementation(() => (now += 10))
  const { result, unmount } = await renderHook(() => useDatabaseQuery(read, tables, prepare), {
    wrapper,
  })

  expect(read).not.toHaveBeenCalled()
  expect(result.current.status).toBe('loading')
  await act(() => mockScheduled.shift()!.work())
  expect(read).toHaveBeenCalledTimes(1)
  expect(result.current.status).toBe('loading')
  const interrupted = mockScheduled.shift()!

  await act(() => {
    value = 2
    notify('boards')
  })
  expect(interrupted.cancel).toHaveBeenCalled()
  await act(() => interrupted.work())
  expect(result.current.status).toBe('loading')
  await finishScheduled()
  expect(result.current.data).toBe(2)

  await act(() => result.current.retry())
  const abandoned = mockScheduled.shift()!
  await unmount()
  expect(abandoned.cancel).toHaveBeenCalled()
  await act(() => abandoned.work())
  expect(read).toHaveBeenCalledTimes(2)
  jest.restoreAllMocks()
})
