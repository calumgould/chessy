import { fetch } from 'expo/fetch'

import readAnalysis, { maxAnalysisHtmlBytes } from '@/services/sharedChessComAnalysis'

jest.mock('expo/fetch', () => ({ fetch: jest.fn() }))

const request = jest.mocked(fetch)
const url = 'https://www.chess.com/a/Ab12/analysis'
const html = `<script>
window.chesscom.analysis = {
  pgn: '1. e4 e5 *',
};
</script>`
const bytes = (value: string) => new TextEncoder().encode(value)
const response = (chunks = [bytes(html)]) => {
  let index = 0
  const reader = {
    read: jest.fn(async () =>
      index < chunks.length ? { done: false, value: chunks[index++] } : { done: true }
    ),
    cancel: jest.fn(async () => {}),
    releaseLock: jest.fn(),
  }
  const value = {
    status: 200,
    headers: new Headers({ 'content-type': 'text/html', 'content-length': '1' }),
    body: { getReader: () => reader },
  }

  request.mockResolvedValue(value as unknown as Awaited<ReturnType<typeof fetch>>)

  return { reader, value }
}

beforeEach(() => request.mockReset())
afterEach(() => jest.useRealTimers())

it('uses a normalized, cookie-free request with redirects disabled and cleans up the stream', async () => {
  const { reader } = response([bytes(html.slice(0, 20)), bytes(html.slice(20))])

  expect(
    await readAnalysis('https://chess.com/a/Ab12?source=share', new AbortController().signal)
  ).toBe('1. e4 e5 *')

  expect(request).toHaveBeenCalledWith(url, {
    headers: { Accept: 'text/html' },
    credentials: 'omit',
    redirect: 'error',
    signal: expect.any(AbortSignal),
  })

  expect(reader.cancel).toHaveBeenCalledTimes(1)
  expect(reader.releaseLock).toHaveBeenCalledTimes(1)
})

it('never fetches an unsupported URL', async () => {
  await expect(
    readAnalysis('https://example.com/a/Ab12', new AbortController().signal)
  ).rejects.toThrow()

  expect(request).not.toHaveBeenCalled()
})

it('rejects failed responses before reading the body', async () => {
  const { reader, value } = response()

  value.status = 403
  await expect(readAnalysis(url, new AbortController().signal)).rejects.toThrow()
  expect(reader.read).not.toHaveBeenCalled()
  expect(reader.cancel).toHaveBeenCalledTimes(1)
})

it('bounds actual bytes despite false metadata and rejects malformed UTF-8', async () => {
  for (const chunks of [
    [new Uint8Array(maxAnalysisHtmlBytes), bytes('overflow')],
    [new Uint8Array([0xc3, 0x28])],
  ]) {
    const { reader } = response(chunks)

    await expect(readAnalysis(url, new AbortController().signal)).rejects.toThrow()
    expect(request.mock.calls.at(-1)![1]!.signal!.aborted).toBe(true)
    expect(reader.releaseLock).toHaveBeenCalledTimes(1)
  }
})

it.each(['headers', 'body', 'owner'])(
  'aborts pending work on timeout or owner cancellation: %s',
  async phase => {
    jest.useFakeTimers()

    const owner = new AbortController()
    const { reader, value } = response()
    const blocked = (signal: AbortSignal) =>
      new Promise<never>((_, reject) => {
        signal.addEventListener('abort', () => reject(new Error('aborted')))
      })

    request.mockImplementation(async (_, options) => {
      const signal = options!.signal!

      if (phase === 'headers') {
        return await blocked(signal)
      }

      reader.read.mockImplementation(() => blocked(signal))

      return value as unknown as Awaited<ReturnType<typeof fetch>>
    })

    const rejected = expect(readAnalysis(url, owner.signal)).rejects.toThrow()

    if (phase === 'owner') {
      owner.abort()
    } else {
      await jest.advanceTimersByTimeAsync(10_000)
    }

    await rejected
    expect(request.mock.calls[0][1]!.signal!.aborted).toBe(true)
    expect(jest.getTimerCount()).toBe(0)
  }
)
