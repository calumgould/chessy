import { act, cleanup, renderHook } from '@testing-library/react-native'

import useImportDraft from '@/hooks/sharing/useImportDraft'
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

it('infers players, retains edits on dismissal, and resets only after a committed import', async () => {
  const { result } = await renderHook(() => useImportDraft())

  await act(() => result.current.setPgn('[White "Calum"]\n[Black "Dean"]\n1. e4 *'))
  expect(result.current).toMatchObject({ validationPending: true, canImport: false })
  await validate()
  expect(result.current).toMatchObject({ whitePlayer: 'Calum', blackPlayer: 'Dean' })
  await act(() => result.current.setName('My game'))
  await act(() => result.current.setWhitePlayer(''))
  await act(() => result.current.setBlackPlayer('Edited'))
  await act(() => result.current.dismiss(false))
  expect(result.current).toMatchObject({
    name: 'My game',
    whitePlayer: '',
    blackPlayer: 'Edited',
    canImport: true,
  })

  await act(() => result.current.setPgn('[White "Other"]\n1. d4 d5 *'))
  await validate()
  expect(result.current).toMatchObject({ whitePlayer: '', blackPlayer: 'Edited' })
  await act(() => result.current.dismiss(true))
  expect(result.current).toMatchObject({ pgn: '', name: '', whitePlayer: '', blackPlayer: '' })
})

it('validates the PGN draft and updates eligibility as it changes', async () => {
  const { result } = await renderHook(() => useImportDraft())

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

  await act(() => result.current.setPgn('invalid text'))
  expect(result.current.canImport).toBe(false)
  await validate()
  expect(result.current.validationError).toBeTruthy()

  await act(() => result.current.setPgn('1. d4 d5 *'))
  await validate()
  expect(result.current.canImport).toBe(true)
  expect(result.current.validationError).toBeNull()
})

it('only parses the latest content and cancels on dismiss, hide and unmount', async () => {
  const parse = jest.spyOn(pgnParser, 'default')
  const { result, rerender, unmount } = await renderHook(
    ({ enabled }: { enabled: boolean }) => useImportDraft(enabled),
    { initialProps: { enabled: true } }
  )

  await act(() => result.current.setPgn('invalid old content'))
  await act(() => result.current.setPgn('1. e4 *'))
  expect(parse).not.toHaveBeenCalled()
  await validate()
  expect(parse).toHaveBeenCalledTimes(1)
  expect(parse).toHaveBeenLastCalledWith('1. e4 *')

  await act(() => result.current.setPgn('1. d4 *'))
  expect(result.current).toMatchObject({ canImport: false, validationPending: true })
  await validate()
  expect(parse).toHaveBeenCalledTimes(2)

  await act(() => result.current.setPgn('1. c4 *'))
  await act(() => result.current.dismiss(false))
  await validate()
  expect(parse).toHaveBeenCalledTimes(2)

  await rerender({ enabled: false })
  await act(() => result.current.setPgn('1. Nf3 *'))
  await validate()
  expect(parse).toHaveBeenCalledTimes(2)
  await rerender({ enabled: true })
  await validate()
  expect(result.current.canImport).toBe(true)
  await act(() => result.current.setPgn('1. b3 *'))
  await unmount()
  await validate()
  expect(parse).toHaveBeenCalledTimes(3)
})
