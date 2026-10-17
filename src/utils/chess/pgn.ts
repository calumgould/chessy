import { Chess, DEFAULT_POSITION } from 'chess.js'
import { z } from 'zod'

import type { ParsedPgn } from '@/types/games'
import { CommandError } from '@/utils/data/CommandError'

import { maxGamePlies, maxPgnCharacters } from './gameSchemas'
import { replayMoves } from './position'

export { maxGamePlies, maxPgnCharacters } from './gameSchemas'

const pgnInputSchema = z.string().regex(/\S/)

export const parsePgn = (pgn: string): ParsedPgn => {
  if (!pgnInputSchema.safeParse(pgn).success) {
    throw new CommandError('invalid', 'Paste a PGN game to import.')
  }

  if (pgn.length > maxPgnCharacters) {
    throw new CommandError('invalid', 'This PGN is too large. Import up to 100,000 characters.')
  }

  try {
    const chess = new Chess()

    // chess.js requires the whole input to be one game and follows only its mainline.
    chess.loadPgn(pgn.trim())

    // chess.js adds default headers and can replace Result with the movetext result.
    const headerBlock = pgn.trim().match(/^(?:\s*\[\s*[a-zA-Z]+\s*"[^"]*"\s*\])*/)?.[0] ?? ''
    const headers = Object.fromEntries(
      [...headerBlock.matchAll(/\[\s*([a-zA-Z]+)\s*"([^"]*)"\s*\]/g)].map(match => [
        match[1],
        match[2],
      ])
    )

    for (const [key, value] of Object.entries(headers)) {
      const tag = key.toLowerCase()

      if (
        (tag === 'fen' && value !== DEFAULT_POSITION) ||
        (tag === 'setup' && value !== '0' && value !== '1') ||
        (tag === 'setup' &&
          value === '1' &&
          !Object.keys(headers).some(k => k.toLowerCase() === 'fen')) ||
        (tag === 'variant' && !['standard', 'chess'].includes(value.toLowerCase()))
      ) {
        throw new Error('Unsupported starting position or variant')
      }
    }

    const declaredResult = chess.getHeaders().Result

    if (
      !Object.keys(headers).some(key => key.toLowerCase() === 'result') &&
      (declaredResult === '1-0' || declaredResult === '0-1' || declaredResult === '1/2-1/2')
    ) {
      headers.Result = declaredResult
    }

    const history = chess.history({ verbose: true })
    const moves = history.map(move => move.lan)

    if (!moves.length || moves.length > maxGamePlies || history[0].before !== DEFAULT_POSITION) {
      throw new Error('Unsupported game history')
    }

    replayMoves(moves)

    const white = headers.White?.trim()
    const black = headers.Black?.trim()
    const suggestedName =
      white && white !== '?' && black && black !== '?' ? `${white} vs ${black}` : 'Imported game'

    return { headers, moves, suggestedName }
  } catch {
    throw new CommandError(
      'invalid',
      'Import one valid standard-start PGN game with 1–4,096 half-moves. Custom positions and variants are not supported.'
    )
  }
}
