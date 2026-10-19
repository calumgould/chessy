import { z } from 'zod'

const chessComUrlSchema = z
  .url({ protocol: /^https$/, hostname: /^(?:www\.)?chess\.com$/ })
  .max(2048)
  .transform(value => new URL(value))
  .refine(url => !url.username && !url.password && !url.port)

export const chessComAnalysisUrl = (value: string) => {
  const result = chessComUrlSchema.safeParse(value)

  if (!result.success) {
    return null
  }

  const id = result.data.pathname.match(/^\/a\/([a-z0-9]+)(?:\/analysis)?\/?$/i)?.[1]

  return id ? `https://www.chess.com/a/${id}/analysis` : null
}

const extractChessComAnalysisPgn = (html: string): string => {
  const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)]
  const analyses = scripts.flatMap(script =>
    [...script[1].matchAll(/^\s*window\.chesscom\.analysis\s*=\s*\{([\s\S]*?)^\s*\};\s*$/gm)].map(
      match => match[1]
    )
  )

  if (analyses.length !== 1) {
    throw new Error('Missing or ambiguous analysis data')
  }

  const fields = [...analyses[0].matchAll(/^\s*pgn\s*:\s*(.+)$/gm)]
  const literal = fields[0]?.[1].match(
    /^('(?:\\.|[^'\\\r\n])*'|"(?:\\.|[^"\\\r\n])*")\s*,?\s*$/
  )?.[1]

  if (fields.length !== 1 || !literal) {
    throw new Error('Expected one PGN string')
  }

  const json =
    literal[0] === '"'
      ? literal
      : `"${literal.slice(1, -1).replace(/\\[\s\S]|"/g, character => {
          if (character === "\\'") {
            return "'"
          }

          return character === '"' ? '\\"' : character
        })}"`

  return JSON.parse(json)
}

export default extractChessComAnalysisPgn
