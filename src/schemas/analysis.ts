import { z } from 'zod'

export const uciMoveSchema = z.string().regex(/^[a-h][1-8][a-h][1-8][qrbn]?$/)

export const analysisProfileSchema = z.enum(['quick', 'standard', 'deep'])

export const engineScoreSchema = z.object({
  // Positive scores favour the player whose turn it is in the analysed position.
  unit: z.enum(['cp', 'mate']),
  value: z.number(),
  bound: z.enum(['exact', 'lower', 'upper']),
})

export const maxAnalysisLines = 256

export const engineLineSchema = z.object({
  rank: z.int().min(1).max(maxAnalysisLines),
  depth: z.number().nonnegative().refine(Number.isInteger),
  score: engineScoreSchema,
  pv: z.array(uciMoveSchema).min(1),
  nodes: z.number().nonnegative().optional(),
})

export const analysisResultSchema = z.object({
  boardId: z.string(),
  positionKey: z.string(),
  requestId: z.string(),
  lines: z.array(engineLineSchema).min(1).max(maxAnalysisLines),
  bestMove: z.string().nullable(),
  complete: z.boolean(),
})
