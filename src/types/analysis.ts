import type { z } from 'zod'

import type { analysisResultSchema, engineScoreSchema } from '@/schemas/analysis'

export type EngineIdentity = {
  boardId: string
  positionKey: string
}

export type EngineScore = z.infer<typeof engineScoreSchema>

export type AnalysisResult = z.infer<typeof analysisResultSchema>

export type AnalysisState = {
  status: 'idle' | 'analyzing' | 'ready' | 'error'
  identity: (EngineIdentity & { requestId: string }) | null
  analysis: AnalysisResult | null
  error: string | null
}
