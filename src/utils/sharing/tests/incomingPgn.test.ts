import type { IncomingShare, ReadSharedFile } from '@/types/sharing'
import {
  maxSharedPgnBytes,
  normalizeIncomingPgn as normalize,
  shareDeliveryId,
} from '@/utils/sharing/incomingPgn'

const pgn = '[Site "https://www.chess.com/game/live/123"]\n\n1. e4 e5 2. Nf3 *'
const path =
  'file:///private/var/mobile/Containers/Shared/AppGroup/11111111-1111-1111-1111-111111111111/22222222-2222-2222-2222-222222222222.pgn'
const text = (value: string): IncomingShare => ({ type: 'text', text: value, files: null })
const attachment = (): IncomingShare => ({
  type: 'file',
  files: [{ path, fileName: 'game.pgn', mimeType: 'application/octet-stream', size: null }],
})
const read = jest.fn(async () => new TextEncoder().encode(pgn))

const deleteFile = jest.fn()
const readAnalysis = jest.fn(async () => pgn)
const normalizeIncomingPgn = (share: IncomingShare, readFile: ReadSharedFile) =>
  normalize(share, readFile, deleteFile, readAnalysis)

beforeEach(() => {
  read.mockClear()
  deleteFile.mockReset()
  readAnalysis.mockReset()
  readAnalysis.mockResolvedValue(pgn)
})

it('keeps PGN text, including a Site link extracted by the wrapper, for confirmation only', async () => {
  expect(
    await normalizeIncomingPgn(
      { ...text(pgn), webUrl: 'https://www.chess.com/game/live/123', type: 'weburl' },
      read
    )
  ).toEqual({ pgn, error: null })

  expect(await normalizeIncomingPgn(text('1. d4 d5 *'), read)).toEqual({
    pgn: '1. d4 d5 *',
    error: null,
  })

  expect(read).not.toHaveBeenCalled()
})

it.each([
  '{https://www.chess.com/game/live/123}\n1. e4 e5 *',
  '{https://www.chess.com/game/live/123}\ne4 e5 *',
])(
  'keeps valid PGN with an initial URL comment ahead of extracted-link guidance: %s',
  async pgn => {
    expect(
      await normalizeIncomingPgn(
        { ...text(pgn), webUrl: 'https://www.chess.com/game/live/123', type: 'weburl' },
        read
      )
    ).toEqual({ pgn, error: null })

    expect(read).not.toHaveBeenCalled()
  }
)

it.each([
  '[Site "https://www.chess.com/game/live/123"]\n1. e5 *',
  '{https://www.chess.com/game/live/123}\n1. e5 *',
])('retains an invalid PGN export with an extracted link for correction: %s', async pgn => {
  expect(
    await normalizeIncomingPgn(
      { ...text(pgn), webUrl: 'https://www.chess.com/game/live/123', type: 'weburl' },
      read
    )
  ).toEqual({ pgn, error: expect.any(String) })

  expect(read).not.toHaveBeenCalled()
})

it('reads one local .pgn attachment with an actual bounded read and strict UTF-8 decoding', async () => {
  expect(await normalizeIncomingPgn(attachment(), read)).toEqual({ pgn, error: null })
  expect(read).toHaveBeenCalledWith(path, maxSharedPgnBytes + 1)
  expect(deleteFile).not.toHaveBeenCalled()
})

it.each(['https://www.chess.com/game/live/123', 'https://chess.com/game/daily/123?x=1'])(
  'gives export steps for a Chess.com game link: %s',
  async url => {
    expect(await normalizeIncomingPgn(text(url), read)).toMatchObject({
      pgn: '',
      error: expect.stringContaining('Analysis → Options → Share'),
    })

    expect(read).not.toHaveBeenCalled()
  }
)

it.each([
  'https://example.com/game.pgn',
  'https://chess.com.evil.test/game/live/123',
  'http://chess.com/game/live/123',
  'https://user:password@chess.com/game/live/123',
  'file:///private/secret.pgn',
  'chessy://dataUrl=anything',
  'https://www.chess.com:8443/a/Ab12',
  'https://user:password@www.chess.com/a/Ab12',
  'https://www.chess.com/analysis/game/live/123',
  'https://chess.com.evil.test/a/Ab12',
])('rejects unsupported URLs without opening, fetching or reading: %s', async url => {
  expect(await normalizeIncomingPgn(text(url), read)).toMatchObject({
    pgn: '',
    error: expect.stringContaining('Links cannot be imported'),
  })

  expect(read).not.toHaveBeenCalled()
  expect(readAnalysis).not.toHaveBeenCalled()
})

it('recognizes an extracted Chess.com link with surrounding share text, and rejects unsupported empty media', async () => {
  expect(
    await normalizeIncomingPgn(
      {
        ...text('See my game: https://www.chess.com/game/live/123'),
        webUrl: 'https://www.chess.com/game/live/123',
      },
      read
    )
  ).toMatchObject({ error: expect.stringContaining('Analysis → Options → Share') })

  expect(await normalizeIncomingPgn({ type: 'media', files: null }, read)).toMatchObject({
    error: expect.stringContaining('Other file types'),
  })

  expect(read).not.toHaveBeenCalled()
})

it('retains bounded invalid PGN so it can be corrected, and rejects binary text', async () => {
  expect(await normalizeIncomingPgn(text('not a game'), read)).toMatchObject({
    pgn: 'not a game',
    error: expect.any(String),
  })

  expect(await normalizeIncomingPgn(text('1. e4\u0000 e5'), read)).toMatchObject({
    pgn: '',
    error: expect.stringContaining('binary'),
  })
})

it('rejects unsafe text ahead of an extracted link without retaining or reading it', async () => {
  for (const pgn of ['1. e4\u0000 e5 *', 'é'.repeat(50_001)]) {
    expect(
      await normalizeIncomingPgn(
        { ...text(pgn), webUrl: 'https://www.chess.com/game/live/123' },
        read
      )
    ).toEqual({ pgn: '', error: expect.any(String) })
  }

  expect(read).not.toHaveBeenCalled()
})

it('rejects character and actual UTF-8 byte excess without truncating', async () => {
  for (const value of [' '.repeat(100_001), 'é'.repeat(50_001)]) {
    expect(await normalizeIncomingPgn(text(value), read)).toMatchObject({
      pgn: '',
      error: expect.stringContaining('too large'),
    })
  }

  expect(
    await normalizeIncomingPgn(text(pgn + ' '.repeat(100_000 - pgn.length)), read)
  ).toMatchObject({ error: null })
})

it.each([
  { fileName: 'game.pdf' },
  { mimeType: 'image/png' },
  { size: 100_001 },
  { size: -1 },
  { size: Number.NaN },
])('rejects unsupported file metadata before reading: %j', async change => {
  const share = attachment()

  share.files![0] = { ...share.files![0], ...change }
  expect(await normalizeIncomingPgn(share, read)).toMatchObject({
    pgn: '',
    error: expect.any(String),
  })

  expect(read).not.toHaveBeenCalled()
  expect(deleteFile).toHaveBeenCalledWith(path)
})

it('rejects multiple and mixed payloads rather than choosing a game', async () => {
  const share = attachment()

  expect(
    await normalizeIncomingPgn({ ...share, files: [...share.files!, ...share.files!] }, read)
  ).toMatchObject({ pgn: '', error: expect.stringContaining('one PGN') })

  expect(await normalizeIncomingPgn({ ...share, text: pgn }, read)).toMatchObject({
    pgn: '',
    error: expect.stringContaining('one PGN'),
  })

  expect(await normalizeIncomingPgn(text('1. e4 e5 1-0\n\n1. d4 d5 0-1'), read)).toMatchObject({
    error: expect.any(String),
  })

  expect(read).not.toHaveBeenCalled()
})

it('rejects actual oversize despite metadata, invalid UTF-8, binary files and failed reads', async () => {
  expect(
    await normalizeIncomingPgn(attachment(), async () => new Uint8Array(100_001))
  ).toMatchObject({ error: expect.stringContaining('too large') })

  expect(
    await normalizeIncomingPgn(attachment(), async () => new Uint8Array([0xc3, 0x28]))
  ).toMatchObject({ error: expect.stringContaining('UTF-8') })

  expect(
    await normalizeIncomingPgn(attachment(), async () => new Uint8Array([0, 1, 2]))
  ).toMatchObject({ error: expect.stringContaining('binary') })

  expect(
    await normalizeIncomingPgn(attachment(), async () => {
      throw new Error('private path')
    })
  ).toMatchObject({ error: expect.not.stringContaining('private path') })
})

it.each([
  { ...text('https://chess.com/a/Ab12') },
  {
    type: 'weburl',
    webUrl: 'https://www.chess.com/a/Ab12/analysis/?source=share#board',
    files: null,
  },
  { ...text('See my analysis'), webUrl: 'https://www.chess.com/a/Ab12' },
])('loads a recognized shared analysis link into the current PGN preview: %j', async share => {
  expect(await normalizeIncomingPgn(share, read)).toEqual({ pgn, error: null })
  expect(readAnalysis).toHaveBeenCalledWith('https://www.chess.com/a/Ab12/analysis')
  expect(read).not.toHaveBeenCalled()
})

it.each([
  '[Site "https://www.chess.com/a/Ab12/analysis"]\n\n1. e4 e5 *',
  '{https://www.chess.com/a/Ab12}\n1. e4 e5 *',
  '[Site "https://www.chess.com/a/Ab12"]\n1. e5 *',
  '1. e4\u0000 e5 *',
  'é'.repeat(50_001),
])(
  'never fetches an extracted analysis link when PGN or unsafe text takes precedence',
  async pgn => {
    await normalizeIncomingPgn({ ...text(pgn), webUrl: 'https://www.chess.com/a/Ab12' }, read)
    expect(readAnalysis).not.toHaveBeenCalled()
  }
)

it.each(['not a game', '1. e5 *', 'é'.repeat(50_001), ' '.repeat(100_001), '1. e4\u0000 e5 *'])(
  'validates fetched PGN with the existing parser and limits before offering a draft',
  async remotePgn => {
    readAnalysis.mockResolvedValue(remotePgn)
    expect(await normalizeIncomingPgn(text('https://www.chess.com/a/Ab12'), read)).toEqual({
      pgn: '',
      error: expect.stringContaining('Analysis → Options → Share'),
    })
  }
)

it('offers safe PGN export steps after a fetch failure without leaking error details', async () => {
  readAnalysis.mockRejectedValue(new Error('secret response body https://private.test/'))

  const draft = await normalizeIncomingPgn(text('https://www.chess.com/a/Ab12'), read)

  expect(draft).toEqual({ pgn: '', error: expect.stringContaining('Analysis → Options → Share') })
  expect(draft.error).not.toContain('secret')
  expect(draft.error).not.toContain('private.test')
})

it('uses native delivery nonces, with a bounded fingerprint fallback for missing identity', () => {
  const first = 'chessy://dataUrl=chessyShareKey?nonce=11111111-1111-1111-1111-111111111111#text'
  const second = first.replace(/11111111/g, '22222222')

  expect(shareDeliveryId(first, text(pgn), null)).toBe(shareDeliveryId(first, text(pgn), null))
  expect(shareDeliveryId(first, text(pgn), null)).not.toBe(shareDeliveryId(second, text(pgn), null))
  expect(shareDeliveryId(null, text(pgn), null)).toBe(shareDeliveryId(null, text(pgn), null))
  expect(shareDeliveryId(null, text(pgn), null)).not.toBe(
    shareDeliveryId(null, text('1. d4 d5'), null)
  )
})
