import type { EngineScore } from '@/types/analysis'

const reverseScoreBound = (bound: EngineScore['bound']): EngineScore['bound'] =>
  bound === 'lower' ? 'upper' : bound === 'upper' ? 'lower' : 'exact'

export default reverseScoreBound
