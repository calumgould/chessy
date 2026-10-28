import { type ReactNode, useMemo, useState } from 'react'
import { ScrollView, View } from 'react-native'

import EvaluationBar from '@/components/chess/analysis/EvaluationBar'
import SourceBoard from '@/components/chess/board/SourceBoard'
import HistoryControls from '@/components/chess/history/HistoryControls'
import MovePillStrip from '@/components/chess/history/MovePillStrip'
import GameReviewSummaryModal from '@/components/modals/GameReviewSummaryModal'
import useGameReviewSummary from '@/hooks/chess/useGameReviewSummary'
import useMoveFeedback from '@/hooks/chess/useMoveFeedback'
import useReviewPlayback from '@/hooks/chess/useReviewPlayback'
import Dimens from '@/theme/dimens'
import type { BoardRecord } from '@/types/boards'
import type { ReviewDisplayProgress, SourceFrame } from '@/types/games'
import type { Preferences } from '@/types/settings'
import { getOppositeOrientation } from '@/utils/chess/board/orientation'
import { formatMoveLabel } from '@/utils/chess/history/formatMoveLabel'
import { cursorFeedback } from '@/utils/chess/history/moveFeedback'
import { clampPly } from '@/utils/chess/history/ply'
import { type prepareReview, reviewEvaluation } from '@/utils/chess/review/reviewPresentation'

import GameReviewMoveFeedback from './GameReviewMoveFeedback'
import GameReviewProgress from './GameReviewProgress'

type GameReviewResultsProps = {
  settings: Preferences | undefined
  boardId: string
  board: BoardRecord | null
  sourceFrames: SourceFrame[]
  prepared: ReturnType<typeof prepareReview> | null
  progress: ReviewDisplayProgress | null
  notice?: ReactNode
  saveFailure?: { onRetry: () => void; enabled: boolean }
}

const GameReviewResults = ({
  boardId,
  board,
  sourceFrames,
  prepared,
  progress,
  notice,
  saveFailure,
  settings,
}: GameReviewResultsProps) => {
  const [summaryOpen, setSummaryOpen] = useState(false)
  const [view, setView] = useState({ id: board?.id, orientation: board?.orientation ?? 'white' })

  const source = JSON.stringify([boardId, board?.moves])

  const evidenceKey = prepared
    ? JSON.stringify([source, prepared.review.createdAt, prepared.review.profile])
    : null
  const blocked = summaryOpen || Boolean(progress) || !prepared

  const playFeedback = useMoveFeedback(source, settings, blocked)

  const playback = useReviewPlayback(
    source,
    board?.moves.length ?? 0,
    blocked,
    0,
    step => {
      const event = cursorFeedback(
        board?.moves ?? [],
        step.from,
        step.to,
        step.jump,
        sourceFrames[step.to]?.san
      )

      if (event) {
        playFeedback(event)
      }
    },
    settings?.autoplayIntervalMs
  )

  const { sheet, close } = useGameReviewSummary({
    evidenceKey,
    progress,
    summaryOpen,
    pause: playback.pause,
  })

  const frames = prepared?.frames ?? sourceFrames

  const pills = useMemo(
    () =>
      frames.map((frame, ply) => ({
        ply,
        san: frame.san,
        grade: ply && prepared && !progress ? prepared.moves[ply - 1].grade : undefined,
      })),
    [frames, prepared, progress]
  )

  if (view.id !== board?.id) {
    setView({ id: board?.id, orientation: board?.orientation ?? 'white' })
  }

  const lastPly = frames.length - 1
  const ply = progress ? clampPly(progress.ply, lastPly) : playback.ply
  const frame = frames[ply] ?? frames[0]
  const move = prepared && ply ? prepared.moves[ply - 1] : null

  const flipBoard = () => {
    playback.pause()
    setView(value => ({
      ...value,
      orientation: getOppositeOrientation(value.orientation),
    }))
  }

  return (
    <>
      <View
        style={{
          flex: 1,
          minHeight: 0,
          width: '100%',
          maxWidth: Dimens.contentWidth,
          alignSelf: 'center',
          paddingHorizontal: Dimens.padding.small,
          paddingVertical: Dimens.padding.small,
          gap: Dimens.margin.small,
        }}
      >
        <ScrollView
          style={{ flexGrow: 0, flexShrink: 1 }}
          contentContainerStyle={{ gap: Dimens.margin.medium }}
          showsVerticalScrollIndicator={false}
          alwaysBounceVertical={false}
          contentInsetAdjustmentBehavior='never'
        >
          <EvaluationBar
            key={boardId}
            evaluation={prepared?.frames[ply].evaluation ?? reviewEvaluation(undefined, ply, null)}
            loading={Boolean(progress)}
          />

          {progress ? (
            <GameReviewProgress progress={progress} />
          ) : (
            <GameReviewMoveFeedback
              move={saveFailure ? null : move}
              title={
                saveFailure
                  ? 'Couldn’t save review'
                  : ply
                    ? formatMoveLabel(ply, frame.san, { numberBlackMoves: true })
                    : undefined
              }
              summary={saveFailure ? 'Your analysis is ready. Try saving again.' : undefined}
              onRetry={saveFailure?.onRetry}
              retryDisabled={saveFailure ? !saveFailure.enabled : undefined}
            />
          )}

          <View style={{ width: '100%', aspectRatio: 1, flexShrink: 0 }}>
            <SourceBoard
              boardId={`review-${boardId}`}
              frame={frame}
              orientation={view.orientation}
              overlay={!progress ? prepared?.overlays[ply] : undefined}
              grade={!progress ? move?.grade : undefined}
              animateMoves={!progress && Boolean(prepared) && playback.animateMoves}
            />
          </View>

          {notice}
        </ScrollView>

        <MovePillStrip
          moves={pills}
          cursor={ply}
          onCursor={playback.select}
          disabled={Boolean(progress) || !prepared}
        />

        <HistoryControls
          compact
          disabled={Boolean(progress) || !prepared}
          status=''
          cursor={ply}
          lastPly={lastPly}
          onCursor={playback.select}
          onStep={playback.step}
          onFlip={flipBoard}
          canPlaySuggestedMove={false}
          onPlaySuggestedMove={() => {}}
          onTogglePlayback={playback.playing ? playback.pause : playback.toggle}
          playing={playback.playing}
        />
      </View>

      <GameReviewSummaryModal
        ref={sheet}
        counts={prepared?.counts ?? null}
        players={board}
        onClose={close}
        onPresentedChange={setSummaryOpen}
      />
    </>
  )
}

export default GameReviewResults
