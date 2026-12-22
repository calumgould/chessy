import { openDatabaseSync } from 'expo-sqlite'

import createCommands from '@/data/commands'
import { readSettingsRow } from '@/data/queries'
import openChessDatabase from '@/data/startup'
import createExpoClient from '@testing/utils/expoClient'

jest.mock('expo-sqlite', () => ({ openDatabaseSync: jest.fn() }))

let fixture: ReturnType<typeof createExpoClient>

beforeEach(() => {
  fixture = createExpoClient()
  jest.mocked(openDatabaseSync).mockReturnValue(fixture.sqlite)
})

afterEach(() => {
  if (!fixture.client.closeSync.mock.calls.length) {
    fixture.client.closeSync()
  }
})

test('startup uses the main SQLite filename, not the original Expo open path', async () => {
  const connection = await openChessDatabase()

  expect(openDatabaseSync).toHaveBeenCalledWith('chessy-relational.db', {
    enableChangeListener: true,
    useNewConnection: true,
  })

  expect(connection.databasePath).toBe('/private/var/mobile/SQLite/chessy-relational.db')
  expect(connection.databasePath).not.toBe(fixture.client.databasePath)
  expect(fixture.client.getAllSync).toHaveBeenCalledWith('PRAGMA database_list')
  expect(readSettingsRow(connection.db).activeBoardId).toBeNull()
  expect(fixture.native.prepare('PRAGMA foreign_keys').get()).toEqual({ foreign_keys: 1 })
  expect(createCommands(connection.db).createBoard('Saved')).toBeTruthy()
  connection.close()
  expect(fixture.client.closeSync).toHaveBeenCalledTimes(1)
})

test.each([
  { rows: [] },
  { rows: [{ seq: 0, name: 'temp', file: '/tmp/another.db' }] },
  { rows: [{ seq: 0, name: 'main', file: '' }] },
  { rows: [{ seq: 0, name: 'main', file: ' ' }] },
])(
  'startup rejects missing main file identity and closes without migrating: $rows',
  async ({ rows }) => {
    fixture.client.getAllSync.mockReturnValue(rows)

    await expect(openChessDatabase()).rejects.toThrow('Database file identity is missing')
    expect(fixture.statements).toHaveLength(0)
    expect(fixture.client.closeSync).toHaveBeenCalledTimes(1)
  }
)

test('a failed identity read closes the connection without writing defaults', async () => {
  fixture.client.getAllSync.mockImplementation(() => {
    throw new Error('read failed')
  })

  await expect(openChessDatabase()).rejects.toThrow('read failed')
  expect(fixture.statements).toHaveLength(0)
  expect(fixture.client.closeSync).toHaveBeenCalledTimes(1)
})
