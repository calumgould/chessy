import { act, cleanup, renderHook } from '@testing-library/react-native'

import useImportDraft from '@/hooks/sharing/useImportDraft'
import useImportFlow from '@/hooks/sharing/useImportFlow'
import useIncomingShares from '@/hooks/sharing/useIncomingShares'
import readAnalysis from '@/services/sharedChessComAnalysis'
import type { IncomingShare, ReadSharedFile, SharedPgnDraft } from '@/types/sharing'

jest.mock('@/services/sharedChessComAnalysis', () => ({ __esModule: true, default: jest.fn() }))

const fetchAnalysis = jest.mocked(readAnalysis)
const analysis: IncomingShare = {
  type: 'weburl',
  webUrl: 'https://www.chess.com/a/Ab12/analysis',
  files: null,
}
const pgn = '1. e4 e5 *'
const blank: IncomingShare = { type: null, text: null, files: null }
const intent: IncomingShare = { type: 'text', text: pgn, files: null }
const url = (index: number) =>
  `chessy://dataUrl=chessyShareKey?nonce=11111111-1111-1111-1111-${String(index).padStart(12, '0')}#text`
const read: ReadSharedFile = async () => new TextEncoder().encode(pgn)
const reset = jest.fn()
const deleteFile = jest.fn()
const source = (shareIntent: IncomingShare, error: string | null = null) => ({
  hasShareIntent: shareIntent !== blank,
  shareIntent,
  error,
  resetShareIntent: reset,
})

afterEach(async () => {
  await cleanup()
  reset.mockClear()
  deleteFile.mockReset()
  fetchAnalysis.mockReset()
})

it('captures a cold receipt before readiness, then waits for manual dismissal without changing its draft', async () => {
  const { result, rerender } = await renderHook(
    ({ ready, receipt }: { ready: boolean; receipt: IncomingShare }) => {
      const shares = useIncomingShares(source(receipt), url(1), read, deleteFile)
      const flow = useImportFlow(shares.incoming, ready, shares.acknowledge)
      const draft = useImportDraft(flow.shared)

      return { shares, flow, draft }
    },
    { initialProps: { ready: false, receipt: intent } }
  )

  expect(result.current.shares.incoming?.pgn).toBe(pgn)
  expect(result.current.flow.mode).toBe('idle')
  expect(reset).toHaveBeenCalledTimes(1)
  await rerender({ ready: true, receipt: blank })
  expect(result.current.flow.mode).toBe('shared')
  await act(() => result.current.flow.dismissImport())
  expect(result.current.flow.mode).toBe('idle')
  await act(() => result.current.flow.openAdd())
  await act(() => result.current.flow.selectAdd('import'))
  expect(result.current.flow.mode).toBe('add')
  await act(() => result.current.flow.dismissAdd())
  expect(result.current.flow.mode).toBe('manual')
  await act(() => result.current.draft.setPgn('manual PGN'))
  await act(() => result.current.draft.setName('Manual name'))
  await rerender({ ready: true, receipt: { ...intent, text: '1. d4 d5 *' } })
  expect(result.current.shares.incoming).toBeNull()
  expect(result.current.draft).toMatchObject({ pgn: 'manual PGN', name: 'Manual name' })
})

it('keeps a captured draft usable when native reset throws and still suppresses redelivery', async () => {
  const warning = jest.spyOn(console, 'warn').mockImplementation(() => {})
  const readFile = jest.fn(read)

  reset.mockImplementationOnce(() => {
    throw new Error('/private/native-share')
  })

  try {
    const { result, rerender } = await renderHook(
      ({ receipt }: { receipt: IncomingShare }) =>
        useIncomingShares(source(receipt), url(1), readFile, deleteFile),
      { initialProps: { receipt: intent } }
    )

    expect(result.current.incoming).toMatchObject({ pgn, error: null })
    await act(() => result.current.acknowledge(result.current.incoming!.id))
    reset.mockImplementationOnce(() => {
      throw new Error('/private/native-share')
    })

    await rerender({ receipt: { ...intent } })

    expect(result.current.incoming).toBeNull()
    expect(reset).toHaveBeenCalledTimes(2)
    expect(warning.mock.calls).toEqual([
      ['Could not acknowledge the received share'],
      ['Could not acknowledge the received share'],
    ])

    expect(readFile).not.toHaveBeenCalled()
  } finally {
    warning.mockRestore()
    reset.mockReset()
  }
})

it('queues warm shares behind an active manual sheet, acknowledges only after dismiss, and preserves the manual draft', async () => {
  const { result, rerender } = await renderHook(
    ({ receipt, index }: { receipt: IncomingShare; index: number }) => {
      const shares = useIncomingShares(source(receipt), url(index), read, deleteFile)
      const flow = useImportFlow(shares.incoming, true, shares.acknowledge)
      const draft = useImportDraft(flow.shared)

      return { shares, flow, draft }
    },
    { initialProps: { receipt: blank, index: 1 } }
  )

  await act(() => result.current.flow.openAdd())
  await act(() => result.current.flow.selectAdd('import'))
  await act(() => result.current.flow.dismissAdd())
  await act(() => result.current.draft.setPgn('manual'))
  await act(() => result.current.draft.setName('retained'))
  await rerender({ receipt: intent, index: 1 })
  expect(result.current.flow.mode).toBe('manual')
  expect(result.current.shares.incoming?.pgn).toBe(pgn)
  await act(() => result.current.flow.dismissImport())
  expect(result.current.flow.mode).toBe('shared')
  await act(() => result.current.draft.setPgn('fixed shared PGN'))
  expect(result.current.draft.pgn).toBe('fixed shared PGN')
  await rerender({ receipt: { ...intent }, index: 2 })
  expect(result.current.flow.shared?.id).toBe('11111111-1111-1111-1111-000000000001')
  await act(() => {
    result.current.draft.dismiss(false)
    result.current.flow.dismissImport()
  })

  expect(result.current.flow.shared?.id).toBe('11111111-1111-1111-1111-000000000002')
  await act(() => {
    result.current.draft.dismiss(true)
    result.current.flow.dismissImport()
  })

  expect(result.current.flow.mode).toBe('idle')
  expect(result.current.draft).toMatchObject({ pgn: 'manual', name: 'retained' })
  await act(() => result.current.draft.dismiss(true))
  expect(result.current.draft).toMatchObject({ pgn: '', name: '' })
})

it('keeps shares queued through Add and review dismissal without acknowledging them as imports', async () => {
  const { result, rerender } = await renderHook(
    ({ receipt }: { receipt: IncomingShare }) => {
      const shares = useIncomingShares(source(receipt), url(1), read, deleteFile)
      const flow = useImportFlow(shares.incoming, true, shares.acknowledge)

      return { shares, flow }
    },
    { initialProps: { receipt: blank } }
  )

  await act(() => result.current.flow.openAdd())
  await act(() => {
    expect(result.current.flow.selectAdd('review')).toBe(true)
    expect(result.current.flow.selectAdd('import')).toBe(false)
  })

  await rerender({ receipt: intent })
  expect(result.current.flow.mode).toBe('add')
  await act(() => result.current.flow.dismissAdd())
  expect(result.current.flow.mode).toBe('review')
  await act(() => {
    result.current.flow.openAdd()
    result.current.flow.dismissAdd()
    result.current.flow.dismissImport()
  })

  expect(result.current.flow.mode).toBe('review')
  await act(() => result.current.flow.dismissReview())
  expect(result.current.flow.mode).toBe('shared')
  expect(result.current.shares.incoming?.pgn).toBe(pgn)
  await act(() => result.current.flow.dismissReview())
  expect(result.current.flow.mode).toBe('shared')
  await act(() => result.current.flow.dismissImport())
  expect(result.current.shares.incoming).toBeNull()
})

it('does not accept stale dismissal, loops or URL-only changes, but permits a later identical intentional share', async () => {
  const { result, rerender } = await renderHook(
    ({ receipt, index }: { receipt: IncomingShare; index: number }) =>
      useIncomingShares(source(receipt), url(index), read, deleteFile),
    { initialProps: { receipt: intent, index: 1 } }
  )
  const first = result.current.incoming!

  await act(() => result.current.acknowledge('wrong-id'))
  expect(result.current.incoming).toEqual(first)
  await rerender({ receipt: intent, index: 2 })
  await act(() => result.current.acknowledge(first.id))
  expect(result.current.incoming).toBeNull()
  await rerender({ receipt: { ...intent }, index: 1 })
  expect(result.current.incoming).toBeNull()
  await rerender({ receipt: { ...intent }, index: 2 })
  expect(result.current.incoming?.pgn).toBe(pgn)
})

it('keeps a full queue bounded and leaves the native pending receipt unacknowledged until room is available', async () => {
  const { result, rerender } = await renderHook(
    ({ receipt, index }: { receipt: IncomingShare; index: number }) =>
      useIncomingShares(source(receipt), url(index), read, deleteFile),
    { initialProps: { receipt: intent, index: 1 } }
  )

  for (let index = 2; index <= 5; index++) {
    await rerender({
      receipt:
        index === 5
          ? {
              type: 'file',
              files: [
                {
                  path: 'owned-copy.pgn',
                  fileName: 'game.pgn',
                  mimeType: 'text/plain',
                  size: 100_001,
                },
              ],
            }
          : { ...intent },
      index,
    })
  }

  expect(deleteFile).not.toHaveBeenCalled()
  expect(reset).toHaveBeenCalledTimes(4)

  for (let index = 1; index <= 5; index++) {
    expect(result.current.incoming?.id).toBe(
      `11111111-1111-1111-1111-${String(index).padStart(12, '0')}`
    )

    await act(() => result.current.acknowledge(result.current.incoming!.id))
  }

  expect(result.current.incoming).toBeNull()
  expect(reset).toHaveBeenCalledTimes(5)
  expect(deleteFile.mock.calls).toEqual([['owned-copy.pgn']])
})

it('rejects stale async file completion after cancellation and keeps later receipts', async () => {
  let finish!: (value: Uint8Array) => void
  const pendingRead: ReadSharedFile = () =>
    new Promise(resolve => {
      finish = resolve
    })
  const file: IncomingShare = {
    type: 'file',
    files: [
      {
        path: 'file:///private/var/mobile/Containers/Shared/AppGroup/11111111-1111-1111-1111-111111111111/22222222-2222-2222-2222-222222222222.pgn',
        fileName: 'game.pgn',
        mimeType: 'text/plain',
        size: null,
      },
    ],
  }
  const { result, rerender, unmount } = await renderHook(
    ({ receipt, index }: { receipt: IncomingShare; index: number }) =>
      useIncomingShares(source(receipt), url(index), pendingRead, deleteFile),
    { initialProps: { receipt: file, index: 1 } }
  )

  expect(result.current.incoming).toBeNull()
  await act(() => result.current.acknowledge('11111111-1111-1111-1111-000000000001'))
  await rerender({ receipt: intent, index: 2 })
  await act(() => finish(new TextEncoder().encode('1. d4 d5 *')))
  expect(result.current.incoming?.pgn).toBe(pgn)
  await unmount()
})

it('keeps remote receipts ordered and deduplicated while a later text share is ready', async () => {
  let finish!: (pgn: string) => void

  fetchAnalysis.mockImplementation(
    async () =>
      await new Promise(resolve => {
        finish = resolve
      })
  )

  const { result, rerender } = await renderHook(
    ({ receipt, index }: { receipt: IncomingShare; index: number }) =>
      useIncomingShares(source(receipt), url(index), read, deleteFile),
    { initialProps: { receipt: analysis, index: 1 } }
  )

  await rerender({ receipt: { ...analysis }, index: 1 })
  await rerender({ receipt: intent, index: 2 })
  expect(fetchAnalysis).toHaveBeenCalledTimes(1)
  expect(result.current.incoming).toBeNull()
  await act(() => finish('1. d4 d5 *'))
  expect(result.current.incoming?.pgn).toBe('1. d4 d5 *')
  await act(() => result.current.acknowledge(result.current.incoming!.id))
  expect(result.current.incoming?.pgn).toBe(pgn)
})

it('aborts remote work on acknowledgment and unmount and ignores late results', async () => {
  const completions: ((pgn: string) => void)[] = []
  const signals: AbortSignal[] = []

  fetchAnalysis.mockImplementation(async (_, signal) => {
    signals.push(signal)

    return await new Promise(resolve => {
      completions.push(resolve)
    })
  })

  const { result, rerender, unmount } = await renderHook(
    ({ receipt, index }: { receipt: IncomingShare; index: number }) =>
      useIncomingShares(source(receipt), url(index), read, deleteFile),
    { initialProps: { receipt: analysis, index: 1 } }
  )

  expect(signals[0].aborted).toBe(false)
  await act(() => result.current.acknowledge('11111111-1111-1111-1111-000000000001'))
  expect(signals[0].aborted).toBe(true)
  await rerender({ receipt: intent, index: 2 })
  await act(() => completions[0]('1. d4 d5 *'))
  expect(result.current.incoming?.pgn).toBe(pgn)
  await rerender({ receipt: { ...analysis }, index: 3 })
  await unmount()
  expect(signals[1].aborted).toBe(true)
  await act(() => completions[1]('1. c4 e5 *'))
})

it('shows safe native errors without leaking payloads and leaves repeated/early dismissals idle', async () => {
  const { result } = await renderHook(() =>
    useIncomingShares(source(blank, '/private/secret'), null, read, deleteFile)
  )

  expect(result.current.incoming?.error).toContain('Could not receive')
  expect(result.current.incoming?.error).not.toContain('/private/')

  const acknowledge = jest.fn()
  const draft: SharedPgnDraft = { id: 'later', pgn, error: null }
  const flow = await renderHook(
    ({ incoming, ready }: { incoming: SharedPgnDraft | null; ready: boolean }) =>
      useImportFlow(incoming, ready, acknowledge),
    { initialProps: { incoming: null as SharedPgnDraft | null, ready: true } }
  )

  await act(() => {
    flow.result.current.dismissAdd()
    flow.result.current.dismissImport()
  })

  expect(flow.result.current.mode).toBe('idle')
  await act(() => flow.result.current.openAdd())
  await flow.rerender({ incoming: draft, ready: true })
  expect(flow.result.current.mode).toBe('add')
  await act(() => flow.result.current.dismissAdd())
  expect(flow.result.current.mode).toBe('shared')
  await act(() => flow.result.current.dismissImport())
  expect(acknowledge).toHaveBeenCalledWith('later')
})
