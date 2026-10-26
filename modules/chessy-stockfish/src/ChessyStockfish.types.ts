export interface StockfishPreparation {
  version: string
  networkSHA256: string
  networkBytes: number
  networkPath: string
  threads: number
  hashMiB: number
}

export interface StockfishRequest {
  requestId: string
  moves: string[]
  nodes?: number
  multiPV?: number
}

export interface StockfishLine {
  rank: number
  pv: string[]
  score: { unit: 'cp' | 'mate'; value: number; bound: 'exact' | 'lowerbound' | 'upperbound' }
  depth: number
  nodes: number
}

export interface StockfishResult {
  requestId: string
  bestMove: string
  lines: StockfishLine[]
  rootFen: string
}
