import readSharedPgnCopy, { deleteSharedPgnCopy } from '@/services/sharedPgnFile'
import { normalizeIncomingPgn } from '@/utils/sharing/incomingPgn'

const root =
  'file:///private/var/mobile/Containers/Shared/AppGroup/11111111-1111-1111-1111-111111111111/'
const uri = root + '22222222-2222-2222-2222-222222222222.pgn'

const fixture = () => {
  const order: string[] = []
  const bytes = new TextEncoder().encode('1. e4 e5 *')
  const handle = {
    readBytes: jest.fn(() => {
      order.push('read')

      return bytes
    }),
    close: jest.fn(() => {
      order.push('close')
    }),
  }
  const file = {
    info: jest.fn(() => ({ exists: true, size: bytes.length })),
    open: jest.fn(() => handle),
    delete: jest.fn(() => {
      order.push('delete')
    }),
  }
  const create = jest.fn(() => file)

  return { order, bytes, handle, file, create }
}

it.each([
  [uri, root],
  [uri, root.replace(/\/$/, '')],
  [uri, root.replace('/private/var/', '/var/')],
  [uri.replace('/private/var/', '/var/'), root],
])(
  'reads only the bounded app-group copy and closes it before deletion: %s, %s',
  async (attachmentUri, containerUri) => {
    const f = fixture()

    expect(await readSharedPgnCopy(attachmentUri, 100_001, containerUri, f.create)).toBe(f.bytes)

    expect(f.create).toHaveBeenCalledWith(attachmentUri)
    expect(f.handle.readBytes).toHaveBeenCalledWith(100_001)
    expect(f.order).toEqual(['read', 'close', 'delete'])
    expect(f.file.delete).toHaveBeenCalledTimes(1)
  }
)

it.each([undefined, root.replace('11111111', '33333333'), root + 'other/', 'https://example.com/'])(
  'never opens or deletes a copy without verified container ownership: %s',
  async container => {
    const f = fixture()

    await expect(readSharedPgnCopy(uri, 100_001, container, f.create)).rejects.toThrow()
    expect(f.create).not.toHaveBeenCalled()
  }
)

it.each([
  root + 'game.pgn',
  root + '22222222-2222-2222-2222-222222222222.sqlite',
  root + 'nested/22222222-2222-2222-2222-222222222222.pgn',
  root.replace(/\/$/, '-other/') + '22222222-2222-2222-2222-222222222222.pgn',
  root,
  uri + '/',
  root + 'nested%2F22222222-2222-2222-2222-222222222222.pgn',
  root + 'nested%2F..%2F22222222-2222-2222-2222-222222222222.pgn',
  uri.replace('.pgn', '%00.pgn'),
  uri.replace('.pgn', '%5C.pgn'),
  uri.replace('.pgn', '%.pgn'),
  uri + '?other=1',
  uri + '#file',
  uri.replace('file:///', 'file://evil/'),
  uri.replace('file:///', 'https://'),
])('leaves unowned, nested, non-wrapper and non-local paths untouched: %s', async path => {
  const f = fixture()

  await expect(readSharedPgnCopy(path, 100_001, root, f.create)).rejects.toThrow()
  expect(f.create).not.toHaveBeenCalled()
})

it.each(['info', 'open', 'read'] as const)(
  'cleans up a verified copy exactly once after %s failure',
  async failure => {
    const f = fixture()
    const fail = () => {
      throw new Error('read failed')
    }

    if (failure === 'info') {
      f.file.info.mockImplementation(fail)
    }

    if (failure === 'open') {
      f.file.open.mockImplementation(fail)
    }

    if (failure === 'read') {
      f.handle.readBytes.mockImplementation(fail)
    }

    await expect(readSharedPgnCopy(uri, 100_001, root, f.create)).rejects.toThrow('read failed')
    expect(f.file.delete).toHaveBeenCalledTimes(1)
    expect(f.handle.close).toHaveBeenCalledTimes(failure === 'read' ? 1 : 0)
    expect(f.order.at(-1)).toBe('delete')
  }
)

it('does not discard captured bytes if close or deletion fails, and still attempts cleanup once', async () => {
  const f = fixture()

  f.handle.close.mockImplementation(() => {
    throw new Error('private close path')
  })

  f.file.delete.mockImplementation(() => {
    throw new Error('private delete path')
  })

  expect(await readSharedPgnCopy(uri, 100_001, root, f.create)).toBe(f.bytes)
  expect(f.handle.close).toHaveBeenCalledTimes(1)
  expect(f.file.delete).toHaveBeenCalledTimes(1)
})

it.each([
  'https://example.com/game.pgn',
  'file:///private/secret.pgn',
  uri + '?elsewhere=1',
  uri.replace('file:///', 'file://evil/'),
  root + 'nested%2F..%2F22222222-2222-2222-2222-222222222222.pgn',
  uri.replace('11111111', '33333333'),
])(
  'rejects an incoming attachment at the file boundary without reading or deleting: %s',
  async path => {
    const f = fixture()
    const read = jest.fn((original: string, limit: number) =>
      readSharedPgnCopy(original, limit, root, f.create)
    )

    expect(
      await normalizeIncomingPgn(
        {
          type: 'file',
          files: [{ path, fileName: 'game.pgn', mimeType: 'text/plain', size: null }],
        },
        read,
        original => deleteSharedPgnCopy(original, root, f.create)
      )
    ).toEqual({ pgn: '', error: expect.stringContaining('Could not read') })

    expect(read).toHaveBeenCalledWith(path, 100_001)
    expect(f.create).not.toHaveBeenCalled()
  }
)

it.each([
  {
    change: { size: 100_001 },
    error: 'This share is too large. Export one PGN up to 100,000 bytes and characters.',
  },
  {
    change: { fileName: 'game.pdf' },
    error: 'Share one .pgn text file. Other file types are not supported.',
  },
  {
    change: { mimeType: 'image/png' },
    error: 'Share one .pgn text file. Other file types are not supported.',
  },
])('deletes an owned rejected copy without reading: $change', async ({ change, error }) => {
  const f = fixture()

  f.file.delete.mockImplementation(() => {
    throw new Error('cleanup failed')
  })

  expect(
    await normalizeIncomingPgn(
      {
        type: 'file',
        files: [{ path: uri, fileName: 'game.pgn', mimeType: 'text/plain', size: null, ...change }],
      },
      jest.fn(),
      path => deleteSharedPgnCopy(path, root, f.create)
    )
  ).toEqual({ pgn: '', error })

  expect(f.file.delete).toHaveBeenCalledTimes(1)
  expect(f.file.info).not.toHaveBeenCalled()
  expect(f.file.open).not.toHaveBeenCalled()
})

it.each(['multiple', 'mixed', 'media'])(
  'cleans every safe rejected %s copy even after a cleanup failure',
  async kind => {
    const first = fixture()
    const second = fixture()
    const other = root + '33333333-3333-3333-3333-333333333333.pgn'
    const create = jest.fn((path: string) => (path === uri ? first.file : second.file))
    const read = jest.fn()

    first.file.delete.mockImplementation(() => {
      throw new Error('cleanup failed')
    })

    const paths = [
      uri,
      root + 'nested/44444444-4444-4444-4444-444444444444.pgn',
      root + '44444444-4444-4444-4444-444444444444.pdf',
      root + '44444444-4444-4444-4444-444444444444.png',
      root + '44444444-4444-4444-4444-444444444444.sqlite',
      'file:///private/44444444-4444-4444-4444-444444444444.pgn',
      other,
    ]
    const files = paths.map(path => ({
      path,
      fileName: 'game.pgn',
      mimeType: 'text/plain',
      size: null,
    }))
    const result = await normalizeIncomingPgn(
      {
        type: kind === 'media' ? 'media' : 'file',
        text: kind === 'mixed' ? '1. e4 e5 *' : null,
        files,
      },
      read,
      path => deleteSharedPgnCopy(path, root, create)
    )

    expect(result).toEqual({
      pgn: '',
      error:
        kind === 'media'
          ? 'Share one .pgn text file. Other file types are not supported.'
          : 'Share one PGN game at a time, as text or a single .pgn file.',
    })

    expect(read).not.toHaveBeenCalled()
    expect(create.mock.calls).toEqual([[uri], [other]])

    for (const f of [first, second]) {
      expect(f.file.delete).toHaveBeenCalledTimes(1)
      expect(f.file.info).not.toHaveBeenCalled()
      expect(f.file.open).not.toHaveBeenCalled()
    }
  }
)

it('normalizes a valid owned attachment with exactly one close-before-delete cleanup', async () => {
  const f = fixture()
  const remove = jest.fn((path: string) => deleteSharedPgnCopy(path, root, f.create))

  expect(
    await normalizeIncomingPgn(
      {
        type: 'file',
        files: [{ path: uri, fileName: 'game.pgn', mimeType: 'text/plain', size: null }],
      },
      (path, limit) => readSharedPgnCopy(path, limit, root, f.create),
      remove
    )
  ).toEqual({ pgn: '1. e4 e5 *', error: null })

  expect(remove).not.toHaveBeenCalled()
  expect(f.order).toEqual(['read', 'close', 'delete'])
  expect(f.file.delete).toHaveBeenCalledTimes(1)
})
