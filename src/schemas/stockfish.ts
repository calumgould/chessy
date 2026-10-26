import { z } from 'zod'

import { engineLineSchema, engineScoreSchema, maxAnalysisLines } from './analysis'

const stockfishResultSchema = z.object({
  requestId: z.string(),
  bestMove: z.string(),
  rootFen: z.string(),
  lines: z
    .array(
      engineLineSchema.extend({
        nodes: z.number().nonnegative(),
        score: engineScoreSchema.extend({ bound: z.enum(['exact', 'lowerbound', 'upperbound']) }),
      })
    )
    .max(maxAnalysisLines),
})

export default stockfishResultSchema
