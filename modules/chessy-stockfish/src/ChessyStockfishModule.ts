import { requireNativeModule } from 'expo'

import type {
  StockfishPreparation,
  StockfishRequest,
  StockfishResult,
} from './ChessyStockfish.types'

interface ChessyStockfishModule {
  prepare(): Promise<StockfishPreparation>
  analyze(request: StockfishRequest): Promise<StockfishResult | null>
  cancel(requestId: string): Promise<void>
  dispose(): Promise<void>
}

export default requireNativeModule<ChessyStockfishModule>('ChessyStockfish')
