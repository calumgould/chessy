import { LegendList, type LegendListRef } from '@legendapp/list/react-native'
import { type ReactNode, useCallback, useEffect, useRef } from 'react'
import { View } from 'react-native'
import { Text, TouchableRipple } from 'react-native-paper'

import Button from '@/components/common/Button'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import { formatMoveLabel } from '@/utils/chess/history/formatMoveLabel'

type MovePill = { ply: number; san: string; visible?: boolean; badge?: ReactNode }

const MovePillStrip = ({
  moves,
  cursor,
  onCursor,
}: {
  moves: readonly MovePill[]
  cursor: number
  onCursor: (cursor: number, jump?: boolean) => void
}) => {
  const { colors, fonts } = useAppTheme()

  const strip = useRef<LegendListRef>(null)
  const currentIndex = moves.findIndex(move => move.ply === cursor)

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
    <LegendList
      ref={strip}
      testID='compact-history-strip'
      horizontal
      data={moves}
      extraData={cursor}
      keyExtractor={move => String(move.ply)}
      recycleItems={false}
      initialScrollIndex={{ index: Math.max(0, currentIndex), viewPosition: 0.5 }}
      columnWrapperStyle={{ gap: Dimens.margin.small / 2 }}
      showsHorizontalScrollIndicator={false}
      showsVerticalScrollIndicator={false}
      style={{ flex: 1 }}
      contentContainerStyle={{
        alignItems: 'center',
        paddingVertical: Dimens.padding.small,
      }}
      onLayout={scrollToCurrent}
      onReady={scrollToCurrent}
      renderItem={({ item: move }) => (
        <View>
          {move.badge ? (
            <TouchableRipple
              borderless
              testID={move.ply === 0 ? 'compact-history-start' : `compact-history-${move.ply}`}
              onPress={() => onCursor(move.ply, true)}
              style={{
                backgroundColor: cursor === move.ply ? colors.elevation.level2 : undefined,
                borderRadius: Dimens.radius.small,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Dimens.margin.small / 2,
                  paddingHorizontal: Dimens.padding.medium,
                  minHeight: 40,
                }}
              >
                <Text
                  variant={cursor === move.ply ? 'titleMedium' : 'bodyLarge'}
                  style={{
                    color: move.visible === false ? colors.onSurfaceVariant : colors.onSurface,
                  }}
                >
                  {formatMoveLabel(move.ply, move.san)}
                </Text>

                {move.badge ?? null}
              </View>
            </TouchableRipple>
          ) : (
            <Button
              testID={move.ply === 0 ? 'compact-history-start' : `compact-history-${move.ply}`}
              mode={cursor === move.ply ? 'contained-tonal' : 'text'}
              textColor={move.visible === false ? colors.onSurfaceVariant : colors.onSurface}
              buttonColor={cursor === move.ply ? colors.elevation.level2 : undefined}
              style={{ borderRadius: Dimens.radius.small }}
              labelStyle={cursor === move.ply ? fonts.titleMedium : fonts.bodyLarge}
              onPress={() => onCursor(move.ply, true)}
            >
              {formatMoveLabel(move.ply, move.san)}
            </Button>
          )}
        </View>
      )}
    />
  )
}

export default MovePillStrip
