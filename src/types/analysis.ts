export type EngineIdentity = {
  boardId: string
  positionKey: string
}

export type EngineScore = {
  /** Scores use the root side-to-move perspective, not White's perspective. */
  unit: 'cp' | 'mate'
  value: number
  bound: 'exact' | 'lower' | 'upper'
}

export type EngineLine = {
  rank: 1 | 2 | 3
  depth: number
  score: EngineScore
  pv: string[]
  nodes?: number
}

export type AnalysisResult = EngineIdentity & {
  requestId: string
  lines: EngineLine[]
  bestMove: string | null
  complete: boolean
}

export type AnalysisInput = EngineIdentity & { moves: string[]; nodes: number }

export type AnalysisState = {
  status: 'idle' | 'analyzing' | 'ready' | 'error'
  identity: (EngineIdentity & { requestId: string }) | null
  analysis: AnalysisResult | null
  error: string | null
}
