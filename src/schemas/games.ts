import { z } from 'zod'

import {
  analysisProfileSchema,
  engineLineSchema,
  engineScoreSchema,
  uciMoveSchema,
} from './analysis'

export const maxPgnCharacters = 100_000

export const maxGamePlies = 4096

export const maxReviewPvPlies = 32

export const gameReviewVersion = 1 as const

export const pgnInputSchema = z.string().regex(/\S/)

export const gameMetadataSchema = z.object({
  boardId: z.string(),
  importedAt: z.int().nonnegative(),
  headers: z
    .unknown()
    .refine(
      (value) =>
        value === null ||
        typeof value !== 'object' ||
        !Object.prototype.hasOwnProperty.call(value, '__proto__')
    )
    .pipe(z.record(z.string(), z.string())),
})

export const reviewPositionSchema = z.object({
  // Number of moves played; zero is the starting position.
  ply: z.int().nonnegative(),
  bestMove: uciMoveSchema.nullable(),
  lines: z
    .array(
      engineLineSchema.extend({
        rank: z.literal([1, 2, 3]),
        depth: z.int().min(1),
        score: engineScoreSchema.extend({ value: z.int() }),
        pv: z.array(uciMoveSchema).min(1).max(maxReviewPvPlies),
        nodes: z.int().nonnegative().optional(),
      })
    )
    .max(3),
})

export const gameReviewSchema = z.object({
  version: z.literal(gameReviewVersion, { error: 'Unsupported game review version' }),
  engineVersion: z.string().regex(/\S/).max(100),
  profile: analysisProfileSchema,
  nodes: z.int().min(1),
  sourceMoves: z.array(uciMoveSchema).min(1).max(maxGamePlies),
  createdAt: z.int().nonnegative(),
  positions: z
    .array(reviewPositionSchema)
    .min(2)
    .max(maxGamePlies + 1),
})
