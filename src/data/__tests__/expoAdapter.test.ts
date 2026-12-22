import { eq, sql } from 'drizzle-orm'
import { drizzle } from 'drizzle-orm/expo-sqlite'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'

import createCommands from '@/data/commands'
import { readActiveBoard, readBoard } from '@/data/queries'
import * as schema from '@/data/schema'
import { positionKey } from '@/utils/chess/board/position'
import createExpoClient from '@testing/utils/expoClient'

import migrations from '../../../drizzle/migrations'

let fixture: ReturnType<typeof createExpoClient>
let db: ReturnType<typeof drizzle<typeof schema>>

beforeEach(() => {
  fixture = createExpoClient()
  db = drizzle(fixture.sqlite, { schema })
})

afterEach(() => fixture.client.closeSync())

const expectFinalized = () => {
  expect(fixture.statements.length).toBeGreaterThan(0)

  for (const statement of fixture.statements) {
    expect(statement.finalizeSync).toHaveBeenCalledTimes(1)
  }
}

test('raw run, get, all and values release their statements and preserve result shapes', () => {
  db.run(sql`create table example (value text)`)
  expect(db.run(sql`insert into example values (${'first'})`).changes).toBe(1)
  expect(db.get(sql`select * from example`)).toEqual({ value: 'first' })
  expect(db.all(sql`select * from example`)).toEqual([{ value: 'first' }])
  expect(db.values(sql`select * from example`)).toEqual([['first']])
  expectFinalized()
})

test.each(['run', 'get', 'all', 'values'] as const)(
  '%s releases a statement after execution fails',
  (method) => {
    fixture.native.function('fail', () => {
      throw new Error('read failure')
    })

    const execute = {
      run: () => db.run(sql`select fail()`),
      get: () => db.get(sql`select fail()`),
      all: () => db.all(sql`select fail()`),
      values: () => db.values(sql`select fail()`),
    }

    expect(execute[method]).toThrow()
    expectFinalized()
  }
)

test.each(['get', 'all'] as const)(
  'mapped %s releases its statement when result mapping fails',
  (method) => {
    const query = db
      .select({
        value: sql`1`.mapWith(() => {
          throw new Error('mapping failed')
        }),
      })
      .from(sql`(select 1)`)

    expect(() => query[method]()).toThrow('mapping failed')
    expectFinalized()
  }
)

test('migrations, mapped reads, relational snapshots and rollback release every one-time statement', async () => {
  fixture.native.exec('PRAGMA foreign_keys = ON')
  await migrate(db, migrations)

  const commands = createCommands(db)
  const id = commands.createBoard('First')
  const board = readActiveBoard(db)!

  commands.playMove({ boardId: id, positionKey: positionKey(board), uci: 'e2e4' })
  expect(readBoard(db, id)).toMatchObject({ cursor: 1, moves: ['e2e4'] })
  expect(db.query.boards.findMany({ with: { moves: true } }).sync()).toHaveLength(1)
  expect(db.select().from(schema.boards).all()[0].name).toBe('First')
  expect(
    db.query.boards.findFirst({ where: eq(schema.boards.id, 'absent') }).sync()
  ).toBeUndefined()

  expect(() =>
    db.transaction((tx) => {
      tx.update(schema.boards).set({ name: 'Rolled back' }).run()
      throw new Error('write failed')
    })
  ).toThrow('write failed')

  expect(readActiveBoard(db)?.name).toBe('First')
  expectFinalized()
})

test('explicit prepared selects and relational queries support placeholders and repeated execution', async () => {
  await migrate(db, migrations)

  const id = createCommands(db).createBoard('First')
  const select = db
    .select()
    .from(schema.boards)
    .where(eq(schema.boards.id, sql.placeholder('id')))
    .prepare()
  const relational = db.query.boards
    .findFirst({ where: eq(schema.boards.id, sql.placeholder('id')), with: { moves: true } })
    .prepare()
  const reusable = fixture.statements.slice(-2)

  for (let index = 0; index < 2; index++) {
    expect(select.get({ id })?.name).toBe('First')
    expect(select.all({ id })).toHaveLength(1)
    expect(select.values({ id })[0][0]).toBe(id)
    expect(relational.get({ id })).toMatchObject({ id, moves: [] })
  }

  for (const statement of reusable) {
    expect(statement.finalizeSync).not.toHaveBeenCalled()
  }
})
