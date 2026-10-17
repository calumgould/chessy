import { DatabaseSync, type SQLInputValue } from 'node:sqlite'

import { Column, fillPlaceholders, is, type Query } from 'drizzle-orm'
import {
  createTableRelationsHelpers,
  extractTablesRelationalConfig,
  type ExtractTablesWithRelations,
} from 'drizzle-orm/relations'
import {
  BaseSQLiteDatabase,
  SQLitePreparedQuery,
  SQLiteSession,
  SQLiteSyncDialect,
  SQLiteTransaction,
  type PreparedQueryConfig,
  type SQLiteExecuteMethod,
  type SQLiteTransactionConfig,
} from 'drizzle-orm/sqlite-core'
import type { SelectedFieldsOrdered } from 'drizzle-orm/sqlite-core/query-builders/select.types'
import type { SQLiteRunResult } from 'expo-sqlite'

import type { ChessDatabase } from '@/types/database'

import * as schema from '../schema'

type RelationalSchema = ExtractTablesWithRelations<typeof schema>

const tables = extractTablesRelationalConfig<RelationalSchema>(schema, createTableRelationsHelpers)
const relationalSchema = {
  fullSchema: schema,
  schema: tables.tables,
  tableNamesMap: tables.tableNamesMap,
}

const bindValue = (value: unknown): SQLInputValue => {
  if (
    value === null ||
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'bigint' ||
    value instanceof Uint8Array
  ) {
    return value
  }

  throw new Error('Unsupported SQLite parameter')
}

/** Executes Drizzle SQL on Node SQLite; no command or query behavior is mocked. */
class NodeQuery extends SQLitePreparedQuery<
  PreparedQueryConfig & { type: 'sync'; run: SQLiteRunResult }
> {
  constructor(
    private readonly native: DatabaseSync,
    query: Query,
    private readonly fields: SelectedFieldsOrdered | undefined,
    method: SQLiteExecuteMethod,
    private readonly mapper?: (rows: unknown[][]) => unknown
  ) {
    super('sync', method, query)
  }

  private params(values: Record<string, unknown> = {}) {
    return fillPlaceholders(this.query.params, values).map(bindValue)
  }

  run(values?: Record<string, unknown>): SQLiteRunResult {
    const result = this.native.prepare(this.query.sql).run(...this.params(values))

    return { changes: Number(result.changes), lastInsertRowId: Number(result.lastInsertRowid) }
  }

  values(values?: Record<string, unknown>): unknown[][] {
    const statement = this.native.prepare(this.query.sql)

    // Array rows preserve joined columns that share a name.
    statement.setReturnArrays(true)

    return statement.all(...this.params(values)) as unknown as unknown[][]
  }

  all(values?: Record<string, unknown>): unknown {
    if (!this.fields && !this.mapper) {
      return this.native.prepare(this.query.sql).all(...this.params(values))
    }

    const rows = this.values(values)

    if (this.mapper) {
      return this.mapper(rows)
    }

    const fields = this.fields ?? []

    return rows.map(row =>
      Object.fromEntries(
        fields.map(({ path, field }, index) => {
          if (path.length !== 1 || !is(field, Column)) {
            throw new Error(
              'Test adapter supports flat column selections and relational mappers only'
            )
          }

          const value = row[index]

          return [path[0], value === null ? null : field.mapFromDriverValue(value)]
        })
      )
    )
  }

  get(values?: Record<string, unknown>): unknown {
    if (this.mapper) {
      const rows = this.values(values).slice(0, 1)

      return rows.length ? this.mapper(rows) : undefined
    }

    const rows = this.all(values)

    if (!Array.isArray(rows)) {
      throw new Error('Expected query rows')
    }

    return rows[0]
  }
}

class NodeTransaction extends SQLiteTransaction<
  'sync',
  SQLiteRunResult,
  typeof schema,
  RelationalSchema
> {
  transaction<T>(): T {
    throw new Error('Nested test transactions are not supported')
  }
}

class NodeSession extends SQLiteSession<'sync', SQLiteRunResult, typeof schema, RelationalSchema> {
  constructor(
    private readonly native: DatabaseSync,
    private readonly sqlDialect: SQLiteSyncDialect
  ) {
    super(sqlDialect)
  }

  prepareQuery(
    query: Query,
    fields: SelectedFieldsOrdered | undefined,
    method: SQLiteExecuteMethod,
    _arrayMode: boolean,
    mapper?: (rows: unknown[][]) => unknown
  ) {
    return new NodeQuery(this.native, query, fields, method, mapper)
  }

  transaction<T>(callback: (tx: NodeTransaction) => T, config?: SQLiteTransactionConfig): T {
    this.native.exec(`BEGIN ${config?.behavior ?? 'deferred'}`)

    try {
      const result = callback(new NodeTransaction('sync', this.sqlDialect, this, relationalSchema))

      this.native.exec('COMMIT')
      return result
    } catch (error) {
      this.native.exec('ROLLBACK')
      throw error
    }
  }
}

export const createNodeDatabase = () => {
  const native = new DatabaseSync(':memory:')
  const dialect = new SQLiteSyncDialect()
  const db: ChessDatabase = new BaseSQLiteDatabase(
    'sync',
    dialect,
    new NodeSession(native, dialect),
    relationalSchema
  )

  native.exec('PRAGMA foreign_keys = ON')

  return { native, db }
}
