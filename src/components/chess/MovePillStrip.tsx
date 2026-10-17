import { type ReactNode, useCallback, useEffect, useRef } from 'react'
import { View } from 'react-native'
import { RectButton, ScrollView } from 'react-native-gesture-handler'
import { Button, Text } from 'react-native-paper'

import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'

type MovePill = { ply: number; san: string; visible?: boolean; badge?: ReactNode }

export const MovePillStrip = ({
  moves,
  cursor,
  onCursor,
}: {
  moves: readonly MovePill[]
  cursor: number
  onCursor: (cursor: number) => void
}) => {
  const { colors } = useAppTheme()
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
        gap: Dimens.spacing.small / 2,
        paddingVertical: Dimens.spacing.small,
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
            <RectButton
              testID={move.ply === 0 ? 'compact-history-start' : `compact-history-${move.ply}`}
              onPress={() => onCursor(move.ply)}
              style={{
                backgroundColor: cursor === move.ply ? colors.elevation.level2 : undefined,
                borderRadius: Dimens.layout.cornerRadius / 2,
              }}
            >
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Dimens.spacing.small / 2,
                  paddingHorizontal: Dimens.spacing.medium,
                  minHeight: 40,
                }}
              >
                <Text
                  style={{
                    color: move.visible === false ? colors.onSurfaceVariant : colors.onSurface,
                    fontSize: 16,
                    fontWeight: cursor === move.ply ? '700' : '500',
                  }}
                >
                  {move.ply % 2 === 1 ? `${Math.ceil(move.ply / 2)}. ` : ''}

                  {move.san}
                </Text>

                {move.badge ?? null}
              </View>
            </RectButton>
          ) : (
            <Button
              testID={move.ply === 0 ? 'compact-history-start' : `compact-history-${move.ply}`}
              mode={cursor === move.ply ? 'contained-tonal' : 'text'}
              textColor={move.visible === false ? colors.onSurfaceVariant : colors.onSurface}
              buttonColor={cursor === move.ply ? colors.elevation.level2 : undefined}
              style={{ borderRadius: Dimens.layout.cornerRadius / 2 }}
              labelStyle={{ fontSize: 16, fontWeight: cursor === move.ply ? '700' : '500' }}
              onPress={() => onCursor(move.ply)}
            >
              {move.ply % 2 === 1 ? `${Math.ceil(move.ply / 2)}. ` : ''}

              {move.san}
            </Button>
          )}
        </View>
      ))}
    </ScrollView>
  )
}
