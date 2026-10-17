import type { z } from 'zod'

import type {
  analysisResultSchema,
  engineLineSchema,
  engineScoreSchema,
} from '@/utils/chess/analysisSchemas'

export type EngineIdentity = {
  boardId: string
  positionKey: string
}

export type EngineScore = z.infer<typeof engineScoreSchema>

export type EngineLine = z.infer<typeof engineLineSchema>

export type AnalysisResult = z.infer<typeof analysisResultSchema>

export type AnalysisInput = EngineIdentity & { moves: string[]; nodes: number }

export type AnalysisState = {
  status: 'idle' | 'analyzing' | 'ready' | 'error'
  identity: (EngineIdentity & { requestId: string }) | null
  analysis: AnalysisResult | null
  error: string | null
}
