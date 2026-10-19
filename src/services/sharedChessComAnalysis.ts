import { fetch } from 'expo/fetch'

import extractChessComAnalysisPgn, { chessComAnalysisUrl } from '@/utils/sharing/chessComAnalysis'

export const maxAnalysisHtmlBytes = 512 * 1024

const readSharedChessComAnalysis = async (url: string, signal: AbortSignal): Promise<string> => {
  const normalizedUrl = chessComAnalysisUrl(url)

  if (!normalizedUrl || signal.aborted) {
    throw new Error('Could not load shared analysis')
  }

  const controller = new AbortController()
  const abort = () => controller.abort()
  const timeout = setTimeout(abort, 10_000)
  let reader: ReadableStreamDefaultReader<Uint8Array> | undefined

  signal.addEventListener('abort', abort)

  try {
    const response = await fetch(normalizedUrl, {
      headers: { Accept: 'text/html' },
      credentials: 'omit',
      redirect: 'error',
      signal: controller.signal,
    })

    reader = response.body?.getReader()

    if (
      controller.signal.aborted ||
      response.status !== 200 ||
      !/^text\/html(?:\s*;|$)/i.test(response.headers.get('content-type') ?? '') ||
      !reader
    ) {
      throw new Error('Unsupported analysis response')
    }

    const decoder = new TextDecoder('utf-8', { fatal: true })
    let bytes = 0
    let html = ''

    while (true) {
      const { done, value } = await reader.read()

      if (controller.signal.aborted) {
        throw new Error('Analysis request cancelled')
      }

      if (done) {
        html += decoder.decode()
        break
      }

      bytes += value.byteLength

      if (bytes > maxAnalysisHtmlBytes) {
        throw new Error('Analysis page too large')
      }

      html += decoder.decode(value, { stream: true })
    }

    return extractChessComAnalysisPgn(html)
  } finally {
    clearTimeout(timeout)
    signal.removeEventListener('abort', abort)
    controller.abort()

    try {
      await reader?.cancel()
    } catch {
      // Aborting the request can also close the body stream.
    } finally {
      reader?.releaseLock()
    }
  }
}

export default readSharedChessComAnalysis
