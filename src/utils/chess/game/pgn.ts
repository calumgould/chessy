import { Chess, DEFAULT_POSITION } from 'chess.js'

import { maxGamePlies, maxPgnCharacters, pgnInputSchema } from '@/schemas/games'
import type { ParsedPgn } from '@/types/games'
import playerName from '@/utils/chess/game/playerName'
import createChessyError from '@/utils/errors/ChessyError'

export { maxGamePlies, maxPgnCharacters } from '@/schemas/games'

const parsePgn = (pgn: string): ParsedPgn => {
  if (!pgnInputSchema.safeParse(pgn).success) {
    throw createChessyError('command.invalid', 'Paste a PGN game to import.', {
      userMessage: 'Paste a PGN game to import.',
    })
  }

  if (pgn.length > maxPgnCharacters) {
    throw createChessyError(
      'command.invalid',
      'This PGN is too large. Import up to 100,000 characters.',
      { userMessage: 'This PGN is too large. Import up to 100,000 characters.' }
    )
  }

  try {
    const chess = new Chess()

    chess.loadPgn(pgn.trim())

    // Read the original headers because chess.js can add or change them.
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

    const whitePlayer = playerName(headers.White)
    const blackPlayer = playerName(headers.Black)
    const suggestedName =
      whitePlayer && blackPlayer ? `${whitePlayer} vs ${blackPlayer}` : 'Imported game'

    return { headers, moves, suggestedName, whitePlayer, blackPlayer }
  } catch (cause) {
    throw createChessyError(
      'command.invalid',
      'Import one valid standard-start PGN game with 1–4,096 half-moves. Custom positions and variants are not supported.',
      {
        userMessage:
          'Import one valid standard-start PGN game with 1–4,096 half-moves. Custom positions and variants are not supported.',
        cause,
      }
    )
  }
}

export default parsePgn
