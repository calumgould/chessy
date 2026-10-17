import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import {
  type ReactNode,
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from 'react'
import { useWindowDimensions, View } from 'react-native'
import { Button, IconButton, ProgressBar, Text } from 'react-native-paper'

import { SheetModal } from '@/components/common/SheetModal'
import { VectorIcon } from '@/components/common/VectorIcon'
import { useReviewPlayback } from '@/hooks/chess/useReviewPlayback'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { BoardRecord } from '@/types/boards'
import type { SourceFrame } from '@/types/games'
import type { GameReviewScreenProps } from '@/types/navigation'
import { type prepareReview } from '@/utils/chess/reviewPresentation'

import { GameReviewSummary } from './GameReviewSummary'
import { HistoryControls } from './HistoryControls'
import { MovePillStrip } from './MovePillStrip'
import { gradeLabels, ReviewGradeBadge } from './ReviewGradeBadge'
import { SourceBoard } from './SourceBoard'

export const GameReviewResults = ({
  boardId,
  board,
  sourceFrames,
  prepared,
  progress,
  notice,
}: {
  boardId: string
  board: BoardRecord | null
  sourceFrames: SourceFrame[]
  prepared: ReturnType<typeof prepareReview> | null
  progress: { ratio: number; ply: number; cancel?: () => void } | null
  notice?: ReactNode
}) => {
  const { colors } = useAppTheme()
  const { fontScale, width, height } = useWindowDimensions()
  const wide = width > height
  const focused = useIsFocused()
  const navigation = useNavigation<GameReviewScreenProps['navigation']>()
  const source = JSON.stringify([boardId, board?.moves])
  const [summaryOpen, setSummaryOpen] = useState(false)
  const playback = useReviewPlayback(
    source,
    board?.moves.length ?? 0,
    summaryOpen || Boolean(progress)
  )
  const [view, setView] = useState({ id: board?.id, orientation: board?.orientation ?? 'white' })

  if (view.id !== board?.id) {
    setView({ id: board?.id, orientation: board?.orientation ?? 'white' })
  }

  const orientation = view.orientation
  const sheet = useRef<BottomSheetModal>(null)
  const presented = useRef<string | null>(null)
  const evidenceKey = prepared
    ? JSON.stringify([source, prepared.review.createdAt, prepared.review.profile])
    : null
  const frames = prepared?.frames ?? sourceFrames
  const ply = progress ? Math.min(progress.ply, frames.length - 1) : playback.ply
  const frame = frames[ply] ?? frames[0]
  const move = prepared && ply ? prepared.moves[ply - 1] : null
  const pills = useMemo(
    () =>
      frames.map((frame, ply) => ({
        ply,
        san: frame.san,
        badge:
          ply && prepared ? <ReviewGradeBadge grade={prepared.moves[ply - 1].grade} /> : undefined,
      })),
    [frames, prepared]
  )

  const summaryAvailable = Boolean(prepared) && !progress
  const { pause } = playback
  const openSummary = useCallback(() => {
    pause()
    sheet.current?.present()
  }, [pause])

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: summaryAvailable
        ? () => (
            <IconButton
              testID='review-summary-open'
              icon={({ size, color }) => (
                <VectorIcon name='format-list-bulleted' size={size} color={color} />
              )}
              iconColor={colors.primary}
              style={{ width: 44, height: 44, margin: 0 }}
              onPress={openSummary}
            />
          )
        : undefined,
    })

    return () => navigation.setOptions({ headerRight: undefined })
  }, [navigation, summaryAvailable, openSummary, colors.primary])

  useEffect(() => {
    if (evidenceKey && !progress && focused && presented.current !== evidenceKey) {
      presented.current = evidenceKey
      openSummary()
    }
  }, [evidenceKey, progress, focused, openSummary])

  useEffect(() => {
    if (summaryOpen && (!focused || !evidenceKey || progress)) {
      sheet.current?.dismiss()
    }
  }, [focused, evidenceKey, progress, summaryOpen])

  const header =
    !progress && prepared ? (
      <View style={{ height: 48, justifyContent: 'center' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text variant='labelLarge' numberOfLines={1} style={{ flex: 1 }}>
            {prepared.frames[ply].evaluation.label}
          </Text>
        </View>

        <View
          style={{
            height: 8,
            borderRadius: 4,
            overflow: 'hidden',
            backgroundColor: colors.surfaceInset,
          }}
        >
          {prepared.frames[ply].evaluation.whiteShare !== null ? (
            <View
              style={{
                width: `${prepared.frames[ply].evaluation.whiteShare! * 100}%`,
                height: '100%',
                backgroundColor: colors.evaluation,
              }}
            />
          ) : null}
        </View>
      </View>
    ) : null
  const feedback =
    !progress && prepared ? (
      <View
        style={{
          height: 128 * fontScale,
          paddingVertical: Dimens.spacing.small,
          gap: Dimens.spacing.small / 2,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Dimens.spacing.small }}>
          {move ? <ReviewGradeBadge grade={move.grade} /> : null}

          <Text variant='titleMedium' numberOfLines={1} style={{ flexShrink: 1 }}>
            {move
              ? `${Math.ceil(move.ply / 2)}${move.side === 'white' ? '.' : '…'} ${move.playedSan} · ${gradeLabels[move.grade]}`
              : 'Starting position'}
          </Text>
        </View>

        {move ? (
          <>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Dimens.spacing.medium }}>
              {move.preferredSan && move.preferredSan !== move.playedSan ? (
                <Text variant='bodyMedium' style={{ fontWeight: '700' }}>
                  <Text variant='labelMedium' style={{ color: colors.onSurfaceVariant }}>
                    Better move:{' '}
                  </Text>

                  {move.preferredSan}
                </Text>
              ) : null}

              {move.lossCp !== null ? (
                <Text variant='bodyMedium' style={{ fontWeight: '700' }}>
                  <Text variant='labelMedium' style={{ color: colors.onSurfaceVariant }}>
                    Eval drop:{' '}
                  </Text>

                  {`${move.lossCp} cp`}
                </Text>
              ) : null}
            </View>

            <Text variant='bodySmall' numberOfLines={3} style={{ color: colors.onSurfaceVariant }}>
              {move.description}
            </Text>
          </>
        ) : null}
      </View>
    ) : null
  const controls = progress ? (
    <View style={{ gap: Dimens.spacing.small, paddingVertical: Dimens.spacing.small }}>
      <View style={{ height: 36 }}>
        <ProgressBar
          testID='review-progress-bar'
          progress={progress.ratio}
          color={colors.primaryContainer}
          style={{
            height: 36,
            borderRadius: Dimens.spacing.small,
            backgroundColor: colors.surfaceInset,
          }}
        />

        <View
          pointerEvents='none'
          style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}
        >
          <Text
            testID='review-progress-percent'
            variant='titleMedium'
          >{`${Math.floor(progress.ratio * 100)}%`}</Text>
        </View>
      </View>

      {notice}

      {progress.cancel ? <Button onPress={progress.cancel}>Cancel</Button> : null}
    </View>
  ) : (
    <>
      {notice}

      {prepared ? (
        <>
          <View
            style={{
              height: 56,
              backgroundColor: colors.surfaceInset,
              borderRadius: Dimens.layout.cornerRadius / 2,
            }}
          >
            <MovePillStrip moves={pills} cursor={ply} onCursor={playback.select} />
          </View>

          <HistoryControls
            status=''
            cursor={ply}
            length={prepared.moves.length}
            onCursor={playback.select}
            onFlip={() => {
              playback.pause()
              setView(value => ({
                ...value,
                orientation: value.orientation === 'white' ? 'black' : 'white',
              }))
            }}
            canPlaySuggestedMove={false}
            onPlaySuggestedMove={() => {}}
            onTogglePlayback={playback.toggle}
            playing={playback.playing}
          />
        </>
      ) : null}
    </>
  )
  const boardView = (
    <SourceBoard
      boardId={`review-${boardId}`}
      frame={frame}
      orientation={orientation}
      overlay={!progress ? prepared?.overlays[ply] : undefined}
      grade={!progress ? move?.grade : undefined}
    />
  )

  return (
    <>
      <View
        style={{
          flex: 1,
          width: '100%',
          maxWidth: wide ? Dimens.layout.detailWidth : Dimens.layout.contentWidth,
          alignSelf: 'center',
          paddingHorizontal: Dimens.spacing.small,
          flexDirection: wide ? 'row' : 'column',
          gap: wide ? Dimens.spacing.medium : 0,
        }}
      >
        {wide ? (
          <>
            <View style={{ flex: 1 }}>
              {header}

              {boardView}
            </View>

            <View style={{ flex: 1, justifyContent: 'center' }}>
              {feedback}

              {controls}
            </View>
          </>
        ) : (
          <>
            {header}

            {feedback}

            {boardView}

            {controls}
          </>
        )}
      </View>

      <SheetModal
        ref={sheet}
        scroll
        detached
        showHandle={false}
        contentPadding={Dimens.spacing.extraLarge}
        onPresentedChange={setSummaryOpen}
      >
        <View style={{ alignItems: 'flex-end' }}>
          <IconButton
            testID='review-summary-close'
            icon={({ color, size }) => <VectorIcon name='close' color={color} size={size} />}
            style={{ margin: 0 }}
            onPress={() => sheet.current?.dismiss()}
          />
        </View>

        {prepared ? <GameReviewSummary counts={prepared.counts} /> : null}
      </SheetModal>
    </>
  )
}
