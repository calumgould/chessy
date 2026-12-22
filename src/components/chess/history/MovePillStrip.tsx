import { LegendList, type LegendListRef } from '@legendapp/list/react-native'
import { useCallback, useEffect, useRef } from 'react'
import { View } from 'react-native'

import ReviewGradeBadge from '@/components/chess/review/ReviewGradeBadge'
import { RowAction, Text } from '@/components/ui'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { MoveGrade } from '@/types/games'
import formatFigurineSan from '@/utils/chess/history/formatFigurineSan'
import { getMoveNumber } from '@/utils/chess/history/formatMoveLabel'
import { getMoveSide } from '@/utils/chess/history/ply'

import MovePairSeparator from './MovePairSeparator'

type MovePill = { ply: number; san: string; visible?: boolean; grade?: MoveGrade }

const MovePillStrip = ({
  moves,
  cursor,
  onCursor,
  disabled = false,
}: {
  disabled?: boolean
  moves: readonly MovePill[]
  cursor: number
  onCursor: (cursor: number, jump?: boolean) => void
}) => {
  const { colors, fonts } = useAppTheme()

  const strip = useRef<LegendListRef>(null)

  const currentIndex = moves.findIndex((move) => move.ply === cursor)

  const scrollToCurrent = useCallback(() => {
    if (currentIndex >= 0) {
      void strip.current?.scrollToIndex({
        index: currentIndex,
        viewPosition: 0.5,
        animated: false,
      })
    }
  }, [currentIndex])

  useEffect(() => {
    scrollToCurrent()
  }, [scrollToCurrent, moves])

  return (
    <View
      style={{
        minHeight: Dimens.control.history,
        justifyContent: 'center',
        paddingVertical: Dimens.padding.small / 2,
        paddingHorizontal: Dimens.padding.small,
        backgroundColor: colors.surfaceInset,
        borderRadius: Dimens.radius.small,
        borderBottomWidth: 1,
        borderBottomColor: colors.outlineVariant,
      }}
    >
      <LegendList
        ref={strip}
        testID='compact-history-strip'
        horizontal
        data={moves}
        extraData={cursor}
        keyExtractor={(move) => String(move.ply)}
        recycleItems={false}
        initialScrollIndex={{ index: Math.max(0, currentIndex), viewPosition: 0.5 }}
        columnWrapperStyle={{ gap: Dimens.margin.small / 2 }}
        ItemSeparatorComponent={MovePairSeparator}
        showsHorizontalScrollIndicator={false}
        showsVerticalScrollIndicator={false}
        style={{ flexGrow: 0, flexShrink: 0 }}
        contentContainerStyle={{ alignItems: 'center' }}
        onLayout={scrollToCurrent}
        onReady={scrollToCurrent}
        renderItem={({ item: move }) => {
          const side = getMoveSide(move.ply)
          const color = move.visible === false ? colors.onSurfaceVariant : colors.onSurface

          return (
            <RowAction
              disabled={disabled}
              testID={move.ply === 0 ? 'compact-history-start' : `compact-history-${move.ply}`}
              onPress={() => onCursor(move.ply, true)}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Dimens.margin.small / 2,
                  paddingHorizontal: Dimens.padding.small,
                  minHeight: 40,
                }}
              >
                {side === 'white' ? (
                  <Text variant='bodyLarge' tone='muted'>
                    {getMoveNumber(move.ply)}.
                  </Text>
                ) : null}

                {move.grade ? <ReviewGradeBadge grade={move.grade} size={18} /> : null}

                <Text variant={cursor === move.ply ? 'titleMedium' : 'bodyLarge'} style={{ color }}>
                  {formatFigurineSan(move.ply, move.san)
                    .split(/([♚♔♛♕♜♖♝♗♞♘♟♙]\uFE0E?)/g)
                    .map((part, index) =>
                      /^[♚♔♛♕♜♖♝♗♞♘♟♙]\uFE0E?$/.test(part) ? (
                        <Text
                          key={index}
                          style={{
                            fontSize: fonts.bodyLarge.fontSize * 1.35,
                            lineHeight: fonts.bodyLarge.lineHeight,
                            fontWeight: '400',
                            color,
                          }}
                        >
                          {part}
                        </Text>
                      ) : (
                        part
                      )
                    )}
                </Text>

                {cursor === move.ply ? (
                  <View
                    pointerEvents='none'
                    style={{
                      position: 'absolute',
                      bottom: Dimens.padding.small / 2,
                      left: Dimens.padding.small,
                      right: Dimens.padding.small,
                      height: 2,
                      borderRadius: Dimens.radius.small,
                      backgroundColor: colors.outline,
                    }}
                  />
                ) : null}
              </View>
            </RowAction>
          )
        }}
      />
    </View>
  )
}

export default MovePillStrip
