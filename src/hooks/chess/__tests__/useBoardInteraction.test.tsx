import { act, cleanup, renderHook } from '@testing-library/react-native'
import type { OnSquareActivate } from '@vibechess/chessboard-native'
import { migrate } from 'drizzle-orm/expo-sqlite/migrator'
import type { ReactNode } from 'react'

import DatabaseProvider from '@/contexts/DatabaseProvider'
import createCommands from '@/data/commands'
import { readBoard } from '@/data/queries'
import useBoardInteraction from '@/hooks/chess/useBoardInteraction'
import { getBoardPosition, positionKey } from '@/utils/chess/board/position'
import createExpoClient from '@testing/utils/expoClient'

import migrations from '../../../../drizzle/migrations'

jest.mock('expo-sqlite', () => ({}))
jest.mock('@/data/startup', () => ({}))
jest.mock('@react-navigation/native', () => ({ useFocusEffect: jest.fn() }))

let database: ReturnType<typeof createExpoClient>
let commands: ReturnType<typeof createCommands>
let boardId: string

beforeEach(async () => {
  database = createExpoClient()
  await migrate(database.db, migrations)
  commands = createCommands(database.db)
  boardId = commands.createBoard('First')
})

afterEach(async () => {
  await cleanup()
  database.native.close()
})

const wrapper = ({ children }: { children: ReactNode }) => (
  <DatabaseProvider connection={{ db: database.db, databasePath: ':memory:', close: () => {} }}>
    {children}
  </DatabaseProvider>
)

const activate = (square: string): Parameters<OnSquareActivate>[0] => ({
  intentId: square,
  boardId,
  basePositionRevision: 1,
  baseSelectionRevision: null,
  square,
  piece: null,
  selectedSquare: null,
  isDestination: false,
  action: 'activate',
  input: 'touch',
})

const rejectMove = () =>
  database.native.exec(`
  CREATE TRIGGER reject_move BEFORE UPDATE ON boards
  BEGIN SELECT RAISE(ABORT, 'disk full'); END;
`)

test('failed moves keep the selected source and committed history for a safe action retry', async () => {
  const board = readBoard(database.db, boardId)!
  const feedback = jest.fn()
  const { result } = await renderHook(
    () => useBoardInteraction(board, getBoardPosition(board), feedback),
    {
      wrapper,
    }
  )

  await act(() => result.current.activateSquare(activate('e2')))
  rejectMove()
  await act(() => result.current.activateSquare(activate('e4')))
  expect(feedback).not.toHaveBeenCalled()
  expect(result.current.selected).toBe('e2')
  expect(result.current.error).toMatch(/Could not save/)
  expect(readBoard(database.db, boardId)!.moves).toEqual([])
  database.native.exec('DROP TRIGGER reject_move')
  await act(() => result.current.activateSquare(activate('e4')))
  expect(result.current.selected).toBeNull()
  expect(result.current.error).toBeNull()
  expect(readBoard(database.db, boardId)!.moves).toEqual(['e2e4'])
  expect(feedback).toHaveBeenCalledTimes(1)
  expect(feedback).toHaveBeenLastCalledWith({ sound: 'move', haptic: true })
  await act(() => result.current.playMove('e2e4'))
  expect(feedback).toHaveBeenCalledTimes(1)
})

test('failed promotion keeps the dialog and piece draft until that move commits', async () => {
  for (const uci of ['a2a4', 'h7h5', 'a4a5', 'h5h4', 'a5a6', 'h4h3', 'a6b7', 'h3g2']) {
    commands.playMove({ boardId, positionKey: positionKey(readBoard(database.db, boardId)!), uci })
  }

  const board = readBoard(database.db, boardId)!
  const feedback = jest.fn()
  const { result } = await renderHook(
    () => useBoardInteraction(board, getBoardPosition(board), feedback),
    {
      wrapper,
    }
  )

  await act(() => result.current.activateSquare(activate('b7')))
  await act(() => result.current.activateSquare(activate('a8')))
  rejectMove()
  await act(() => result.current.promote('n'))
  expect(feedback).not.toHaveBeenCalled()
  expect(result.current.promotionVisible).toBe(true)
  expect(result.current.selected).toBe('b7')
  expect(readBoard(database.db, boardId)!.moves).toEqual(board.moves)
  database.native.exec('DROP TRIGGER reject_move')
  await act(() => result.current.promote('n'))
  expect(result.current.promotionVisible).toBe(false)
  expect(result.current.selected).toBeNull()
  expect(readBoard(database.db, boardId)!.moves.at(-1)).toBe('b7a8n')
  expect(feedback).toHaveBeenCalledTimes(1)
  expect(feedback).toHaveBeenCalledWith({ sound: 'capture', haptic: true })
})

test.each(['declared', 'checkmate'] as const)(
  'finished %s history blocks selections and suggestions while rewound',
  async (kind) => {
    boardId = commands.importPgn(kind === 'declared' ? '1. e4 e5 1-0' : '1. f3 e5 2. g4 Qh4# *')
    commands.setCursor(boardId, 0)

    const board = readBoard(database.db, boardId)!
    const before = database.native.prepare('SELECT total_changes() AS count').get()
    const { result } = await renderHook(() => useBoardInteraction(board, getBoardPosition(board)), {
      wrapper,
    })

    await act(() => result.current.activateSquare(activate('e2')))
    await act(() => result.current.activateSquare(activate('e4')))
    await act(() => result.current.playMove('e2e4', { boardId, positionKey: positionKey(board) }))
    expect(result.current.selected).toBeNull()
    expect(result.current.targets).toEqual([])
    expect(result.current.promotionVisible).toBe(false)
    expect(result.current.error).toBeNull()
    expect(readBoard(database.db, boardId)).toEqual(board)
    expect(database.native.prepare('SELECT total_changes() AS count').get()).toEqual(before)
  }
)

test('unconfirmed local mate permits a rewound alternative but confirmation locks selections', async () => {
  for (const uci of ['f2f3', 'e7e5', 'g2g4', 'd8h4']) {
    commands.playMove({ boardId, positionKey: positionKey(readBoard(database.db, boardId)!), uci })
  }

  commands.setCursor(boardId, 2)

  const board = readBoard(database.db, boardId)!
  const { result } = await renderHook(() => useBoardInteraction(board, getBoardPosition(board)), {
    wrapper,
  })

  await act(() => result.current.activateSquare(activate('b1')))
  expect(result.current.targets).toContain('c3')
  await act(() => result.current.activateSquare(activate('c3')))
  expect(readBoard(database.db, boardId)?.moves).toEqual(['f2f3', 'e7e5', 'b1c3'])

  commands.setCursor(boardId, 2)

  for (const uci of ['g2g4', 'd8h4']) {
    commands.playMove({ boardId, positionKey: positionKey(readBoard(database.db, boardId)!), uci })
  }

  commands.confirmCheckmate({ boardId, positionKey: positionKey(readBoard(database.db, boardId)!) })
  commands.setCursor(boardId, 2)

  const confirmed = readBoard(database.db, boardId)!
  const locked = await renderHook(
    () => useBoardInteraction(confirmed, getBoardPosition(confirmed)),
    { wrapper }
  )

  await act(() => locked.result.current.activateSquare(activate('b1')))
  expect(locked.result.current.selected).toBeNull()
  expect(locked.result.current.targets).toEqual([])
})

test('suggestion commands retain their analyzed key rather than using the current legal position', async () => {
  const analyzedIdentity = { boardId, positionKey: positionKey(readBoard(database.db, boardId)!) }

  commands.playMove({ ...analyzedIdentity, uci: 'e2e4' })

  const board = readBoard(database.db, boardId)!
  const feedback = jest.fn()
  const { result } = await renderHook(
    () => useBoardInteraction(board, getBoardPosition(board), feedback),
    {
      wrapper,
    }
  )

  await act(() => result.current.playMove('e7e5', analyzedIdentity))
  expect(result.current.error).toMatch(/board changed/)
  expect(feedback).not.toHaveBeenCalled()
  expect(readBoard(database.db, boardId)!.moves).toEqual(['e2e4'])
})

test.each([
  { moves: ['e2e4', 'd7d5'], uci: 'e4d5' },
  { moves: ['e2e4', 'a7a6', 'e4e5', 'd7d5'], uci: 'e5d6' },
])(
  'successful suggestion capture uses legal metadata exactly once: $uci',
  async ({ moves, uci }) => {
    for (const move of moves) {
      commands.playMove({
        boardId,
        positionKey: positionKey(readBoard(database.db, boardId)!),
        uci: move,
      })
    }

    const board = readBoard(database.db, boardId)!
    const feedback = jest.fn(() => expect(readBoard(database.db, boardId)!.moves.at(-1)).toBe(uci))
    const { result } = await renderHook(
      () => useBoardInteraction(board, getBoardPosition(board), feedback),
      { wrapper }
    )

    await act(() => result.current.playMove(uci, { boardId, positionKey: positionKey(board) }))
    await act(() => result.current.playMove(uci, { boardId, positionKey: positionKey(board) }))
    expect(feedback).toHaveBeenCalledTimes(1)
    expect(feedback).toHaveBeenCalledWith({ sound: 'capture', haptic: true })
  }
)
