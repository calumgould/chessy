import { act, cleanup, renderHook } from '@testing-library/react-native'

import useImportDraft from '@/hooks/sharing/useImportDraft'
import type { SharedPgnDraft } from '@/types/sharing'
import * as pgnParser from '@/utils/chess/game/pgn'

beforeEach(() => jest.useFakeTimers())
afterEach(async () => {
  await cleanup()
  jest.restoreAllMocks()
  jest.useRealTimers()
})

const validate = async () => {
  await act(() => jest.runAllTimers())
}

it('infers players and keeps explicit edits, clearing and manual/shared draft ownership', async () => {
  const { result, rerender } = await renderHook(
    ({ incoming }: { incoming: SharedPgnDraft | null }) => useImportDraft(incoming),
    { initialProps: { incoming: null as SharedPgnDraft | null } }
  )

  await act(() => result.current.setPgn('[White "Calum"]\n[Black "Dean"]\n1. e4 *'))
  expect(result.current).toMatchObject({ validationPending: true, canImport: false })
  await validate()
  expect(result.current).toMatchObject({ whitePlayer: 'Calum', blackPlayer: 'Dean' })
  await act(() => result.current.setWhitePlayer(''))
  await act(() => result.current.setBlackPlayer('Edited'))
  await act(() => result.current.dismiss(false))
  expect(result.current).toMatchObject({ whitePlayer: '', blackPlayer: 'Edited', canImport: true })

  await rerender({
    incoming: { id: 'one', pgn: '[White "?"]\n[Black "Shared"]\n1. d4 *', error: null },
  })

  await validate()
  expect(result.current).toMatchObject({ whitePlayer: '', blackPlayer: 'Shared' })
  await act(() => result.current.setWhitePlayer('Shared edit'))
  await act(() => result.current.setPgn('[White "Other"]\n1. d4 d5 *'))
  await validate()
  expect(result.current).toMatchObject({ whitePlayer: 'Shared edit', blackPlayer: '' })

  await act(() => result.current.dismiss(true))
  await rerender({ incoming: { id: 'two', pgn: '[White "Next"]\n1. c4 *', error: null } })
  await validate()
  expect(result.current).toMatchObject({ whitePlayer: 'Next', blackPlayer: '' })
  await rerender({ incoming: null })
  expect(result.current).toMatchObject({ whitePlayer: '', blackPlayer: 'Edited' })
  await act(() => result.current.dismiss(true))
  expect(result.current).toMatchObject({ pgn: '', whitePlayer: '', blackPlayer: '' })
})

it('validates the active manual or shared PGN draft and updates eligibility as it changes', async () => {
  const { result, rerender } = await renderHook(
    ({ incoming }: { incoming: SharedPgnDraft | null }) => useImportDraft(incoming),
    { initialProps: { incoming: null as SharedPgnDraft | null } }
  )

  expect(result.current.canImport).toBe(false)
  expect(result.current.validationPending).toBe(false)
  expect(result.current.validationError).toBeNull()

  await act(() => result.current.setPgn('   '))
  expect(result.current.canImport).toBe(false)
  expect(result.current.validationError).toBeNull()

  await act(() => result.current.setPgn('not a PGN'))
  expect(result.current.validationPending).toBe(true)
  await validate()
  expect(result.current.canImport).toBe(false)
  expect(result.current.validationError).toBeTruthy()

  await act(() => result.current.setPgn('1. e4 e5 *'))
  await validate()
  expect(result.current.canImport).toBe(true)
  expect(result.current.validationError).toBeNull()

  await act(() => result.current.setName('Renamed'))
  expect(result.current.canImport).toBe(true)
  expect(result.current.name).toBe('Renamed')

  await rerender({
    incoming: { id: 'shared', pgn: 'invalid shared text', error: 'Share guidance' },
  })

  expect(result.current.canImport).toBe(false)
  await validate()
  expect(result.current.validationError).toBeTruthy()

  await act(() => result.current.setPgn('1. d4 d5 *'))
  await validate()
  expect(result.current.canImport).toBe(true)
  expect(result.current.validationError).toBeNull()
})

it('only parses the latest content and delivery, and cancels on dismiss, hide and unmount', async () => {
  const parse = jest.spyOn(pgnParser, 'default')
  const { result, rerender, unmount } = await renderHook(
    ({ incoming, enabled }: { incoming: SharedPgnDraft | null; enabled: boolean }) =>
      useImportDraft(incoming, enabled),
    { initialProps: { incoming: null as SharedPgnDraft | null, enabled: true } }
  )

  await act(() => result.current.setPgn('invalid old content'))
  await act(() => result.current.setPgn('1. e4 *'))
  expect(parse).not.toHaveBeenCalled()
  await validate()
  expect(parse).toHaveBeenCalledTimes(1)
  expect(parse).toHaveBeenLastCalledWith('1. e4 *')

  await rerender({ incoming: { id: 'one', pgn: '1. d4 *', error: null }, enabled: true })
  await rerender({ incoming: { id: 'two', pgn: '1. d4 *', error: null }, enabled: true })
  expect(result.current).toMatchObject({ canImport: false, validationPending: true })
  await validate()
  expect(parse).toHaveBeenCalledTimes(2)

  await act(() => result.current.setPgn('1. c4 *'))
  await act(() => result.current.dismiss(false))
  await validate()
  expect(parse).toHaveBeenCalledTimes(2)

  await rerender({ incoming: null, enabled: false })
  await act(() => result.current.setPgn('1. Nf3 *'))
  await validate()
  expect(parse).toHaveBeenCalledTimes(2)
  await rerender({ incoming: null, enabled: true })
  await validate()
  expect(result.current.canImport).toBe(true)
  await act(() => result.current.setPgn('1. b3 *'))
  await unmount()
  await validate()
  expect(parse).toHaveBeenCalledTimes(3)
})
