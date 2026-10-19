import { type ReactNode, useCallback, useEffect, useRef } from 'react'
import { View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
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

  const strip = useRef<ScrollView>(null)
  const layouts = useRef(new Map<number, { x: number; width: number }>())
  const viewportWidth = useRef(0)
  const contentWidth = useRef(0)

  const scrollToCurrent = useCallback(() => {
    const layout = layouts.current.get(cursor)

    if (!layout || !viewportWidth.current || !contentWidth.current) {
      return
    }

    const x = Math.max(
      0,
      Math.min(
        layout.x + layout.width / 2 - viewportWidth.current / 2,
        contentWidth.current - viewportWidth.current
      )
    )

    strip.current?.scrollTo({ x, animated: true })
  }, [cursor])

  useEffect(() => {
    scrollToCurrent()
  }, [scrollToCurrent, moves])

  return (
    <ScrollView
      ref={strip}
      testID='compact-history-strip'
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ flex: 1 }}
      contentContainerStyle={{
        alignItems: 'center',
        gap: Dimens.margin.small / 2,
        paddingVertical: Dimens.padding.small,
      }}
      onLayout={event => {
        viewportWidth.current = event.nativeEvent.layout.width
        scrollToCurrent()
      }}
      onContentSizeChange={width => {
        contentWidth.current = width
        scrollToCurrent()
      }}
    >
      {moves.map(move => (
        <View
          key={move.ply}
          onLayout={event => {
            const { x, width } = event.nativeEvent.layout

            layouts.current.set(move.ply, { x, width })

            if (move.ply === cursor) {
              scrollToCurrent()
            }
          }}
        >
          {move.badge ? (
            <TouchableRipple
              borderless
              accessibilityRole='button'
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
      ))}
    </ScrollView>
  )
}

export default MovePillStrip
