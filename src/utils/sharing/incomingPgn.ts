import app from '@/constants/app.json'
import type { DeleteSharedFile, IncomingShare, ReadSharedFile } from '@/types/sharing'
import parsePgn, { maxPgnCharacters } from '@/utils/chess/game/pgn'
import { isChessyError } from '@/utils/errors/ChessyError'
import { chessComAnalysisUrl } from '@/utils/sharing/chessComAnalysis'

export const maxSharedPgnBytes = 100_000

const tooLarge = 'This share is too large. Export one PGN up to 100,000 bytes and characters.'

const validateText = (pgn: string) => {
  if (pgn.length > maxPgnCharacters || new TextEncoder().encode(pgn).length > maxSharedPgnBytes) {
    return { pgn: '', error: tooLarge }
  }

  if (/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffd]/u.test(pgn)) {
    return { pgn: '', error: 'Share a UTF-8 PGN text file, not binary data.' }
  }

  try {
    parsePgn(pgn)

    return { pgn, error: null }
  } catch (error) {
    return {
      pgn,
      error: (isChessyError(error) && error.userMessage) || 'Share one valid PGN game.',
    }
  }
}

export const shareDeliveryId = (url: string | null, share: IncomingShare, error: string | null) => {
  const nonce = url?.match(
    /^chessy:\/\/dataUrl=chessyShareKey\?nonce=([0-9a-f-]{36})#(?:text|weburl|file|media)$/i
  )?.[1]

  if (nonce) {
    return nonce.toLowerCase()
  }

  const value = JSON.stringify([
    share.text?.slice(0, maxPgnCharacters + 1),
    share.text?.length,
    share.webUrl?.slice(0, 2048),
    share.files
      ?.slice(0, 2)
      .map(file => [file.path?.slice(0, 4096), file.fileName?.slice(0, 1024), file.size]),
    error?.slice(0, 2048),
  ])
  let hash = 2166136261

  for (let index = 0; index < value.length; index++) {
    hash = Math.imul(hash ^ value.charCodeAt(index), 16777619)
  }

  return `payload-${value.length}-${hash >>> 0}`
}

export const normalizeIncomingPgn = async (
  share: IncomingShare,
  readFile: ReadSharedFile,
  deleteFile: DeleteSharedFile,
  readAnalysis?: (url: string) => Promise<string>
) => {
  const files = share.files ?? []
  const rejectFiles = (error: string) => {
    for (const file of files) {
      try {
        deleteFile(file.path)
      } catch {
        // Cleanup must not replace the validation error or skip other copies.
      }
    }

    return { pgn: '', error }
  }

  if (share.type === 'media' || (share.type === 'file' && !files.length)) {
    return rejectFiles('Share one .pgn text file. Other file types are not supported.')
  }

  if (files.length > 1 || (files.length && (share.text?.trim() || share.webUrl))) {
    return rejectFiles('Share one PGN game at a time, as text or a single .pgn file.')
  }

  if (files.length) {
    const file = files[0]

    if (
      share.type !== 'file' ||
      !/^[^/\\\u0000]+\.pgn$/i.test(file.fileName ?? '') ||
      ![
        'text/plain',
        'application/x-chess-pgn',
        'application/vnd.chess-pgn',
        'application/x-pgn',
        'application/octet-stream',
      ].includes(file.mimeType?.toLowerCase())
    ) {
      return rejectFiles('Share one .pgn text file. Other file types are not supported.')
    }

    if (
      file.size !== null &&
      (!Number.isSafeInteger(file.size) || file.size < 1 || file.size > maxSharedPgnBytes)
    ) {
      return rejectFiles(tooLarge)
    }

    try {
      const bytes = await readFile(file.path, maxSharedPgnBytes + 1)

      if (bytes.length > maxSharedPgnBytes) {
        return { pgn: '', error: tooLarge }
      }

      const pgn = new TextDecoder('utf-8', { fatal: true }).decode(bytes)

      return validateText(pgn)
    } catch {
      return { pgn: '', error: 'Could not read a UTF-8 PGN. Export the game and share it again.' }
    }
  }

  const text = share.text ?? share.webUrl ?? ''

  if (text.length > maxPgnCharacters) {
    return { pgn: '', error: tooLarge }
  }

  // Check for PGN first: a game's headers can also contain a link.
  const validatedText = validateText(text)

  if (
    validatedText.error === null ||
    (!validatedText.pgn && text.length > 0) ||
    /^\s*(?:\[|\{|\d+\s*\.)/.test(text)
  ) {
    return validatedText
  }

  const link = share.webUrl ?? text.trim()
  const analysisUrl = chessComAnalysisUrl(link)

  if (analysisUrl) {
    try {
      if (readAnalysis) {
        const draft = validateText(await readAnalysis(analysisUrl))

        if (draft.error === null) {
          return draft
        }
      }
    } catch {
      // A blocked or changed page must still offer a PGN export path.
    }

    return {
      pgn: '',
      error: `Could not import this Chess.com analysis link. In Chess.com, open Analysis → Options → Share, then share the PGN with ${app.name}.`,
    }
  }

  try {
    const url = new URL(link)

    if (
      url.protocol === 'https:' &&
      !url.username &&
      !url.password &&
      !url.port &&
      ['chess.com', 'www.chess.com'].includes(url.hostname.toLowerCase()) &&
      /^\/game\/(?:live|daily)\/\d+\/?$/.test(url.pathname)
    ) {
      return {
        pgn: '',
        error: `This is a Chess.com game link, not a PGN. In Chess.com, open Analysis → Options → Share, then share the PGN with ${app.name}.`,
      }
    }

    return { pgn: '', error: 'Links cannot be imported. Share PGN text or one .pgn file instead.' }
  } catch {
    return validatedText
  }
}
