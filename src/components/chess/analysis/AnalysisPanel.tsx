import type { SuggestionActions } from '@/components/chess/analysis/types/suggestions'
import GameResultCard from '@/components/chess/history/GameResultCard'
import { ErrorView, LoadingView, RaisedPanel } from '@/components/ui'
import type useBoardAnalysis from '@/hooks/chess/useBoardAnalysis'
import { gameResultDescriptions } from '@/utils/chess/game/gameResultDescription'
import formatLabel from '@/utils/formatLabel'

import EvaluationHeading from './EvaluationHeading'
import MovesByGrade from './MovesByGrade'
import SuggestionCard from './SuggestionCard'

type Props = ReturnType<typeof useBoardAnalysis> & SuggestionActions

const AnalysisPanel = ({ snapshot, explanation, rejected, retry, position, onPlayMove }: Props) => {
  if (position.noLegalMoves) {
    const reason = position.checkmate ? 'checkmate' : 'stalemate'

    return (
      <GameResultCard
        title={formatLabel(reason)}
        result={position.checkmate ? (position.turn === 'white' ? '0-1' : '1-0') : '1/2-1/2'}
        description={gameResultDescriptions[reason]}
        crowned={position.checkmate}
        statusTestID='analysis-status'
      />
    )
  }

  return (
    <RaisedPanel>
      <EvaluationHeading title='Suggested moves' />

      {snapshot.status === 'error' || rejected ? (
        <ErrorView
          title='Analysis unavailable'
          titleTestID='analysis-status'
          description={
            rejected
              ? 'The engine returned no valid legal continuation.'
              : (snapshot.error ?? undefined)
          }
          onRetry={retry}
          retryLabel='Retry analysis'
          retryButtonProps={{ testID: 'analysis-retry', mode: 'outlined' }}
        />
      ) : !explanation ? (
        <LoadingView />
      ) : (
        <>
          {explanation.lines.map((line, index) => (
            <SuggestionCard
              key={line.rank}
              line={line}
              lossCp={line.lossCp}
              index={index}
              position={position}
              onPlayMove={onPlayMove}
            />
          ))}

          {explanation.gradedMoves.length > 0 ? (
            <MovesByGrade
              key={JSON.stringify(snapshot.identity)}
              moves={explanation.gradedMoves}
              position={position}
              onPlayMove={onPlayMove}
            />
          ) : null}
        </>
      )}
    </RaisedPanel>
  )
}

export default AnalysisPanel
