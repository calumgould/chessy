import { Paths } from 'expo-file-system'

type SharedFile = {
  info: () => { exists: boolean; size?: number }
  open: () => { readBytes: (limit: number) => Uint8Array; close: () => void }
  delete: () => void
}

const validatedLocalPath = (uri: string) => {
  const url = new URL(uri)

  if (url.protocol !== 'file:' || url.host || url.search || url.hash) {
    throw new Error('Unsupported attachment location')
  }

  const path = decodeURIComponent(url.pathname)

  if (path.includes('\\') || path.includes('\u0000') || /\/(?:\.|\.\.)(?:\/|$)/.test(path)) {
    throw new Error('Unsupported attachment location')
  }

  return path.replace(/^\/private\/var\//, '/var/')
}

const assertSharedPgnCopy = (uri: string, containerUri: string | undefined) => {
  if (!containerUri) {
    throw new Error('Share container is unavailable')
  }

  const root = validatedLocalPath(containerUri)
  const path = validatedLocalPath(uri)
  const name = Paths.relative(root, path)

  if (path.endsWith('/') || !/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}\.pgn$/i.test(name)) {
    throw new Error('Unsupported attachment location')
  }
}

export const deleteSharedPgnCopy = (
  uri: string,
  containerUri: string | undefined,
  createFile: (uri: string) => Pick<SharedFile, 'delete'>
) => {
  assertSharedPgnCopy(uri, containerUri)
  createFile(uri).delete()
}

const readSharedPgnCopy = async (
  uri: string,
  limit: number,
  containerUri: string | undefined,
  createFile: (uri: string) => SharedFile
): Promise<Uint8Array> => {
  await Promise.resolve()

  assertSharedPgnCopy(uri, containerUri)

  const file = createFile(uri)
  let handle: ReturnType<SharedFile['open']> | undefined

  try {
    const info = file.info()

    if (!info.exists || !Number.isSafeInteger(info.size) || !info.size) {
      throw new Error('Attachment is missing or unreadable')
    }

    handle = file.open()

    return handle.readBytes(limit)
  } finally {
    try {
      handle?.close()
    } catch {
      // Keep the imported text even if closing the file fails.
    } finally {
      try {
        file.delete()
      } catch {
        // Keep the imported text even if deleting the copy fails.
      }
    }
  }
}

export default readSharedPgnCopy
