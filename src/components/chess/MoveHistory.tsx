import { useCallback, useEffect, useMemo, useRef } from 'react'
import { ScrollView, View } from 'react-native'
import { Button, Text } from 'react-native-paper'

import { EmptyView } from '@/components/common/EmptyView'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { BoardRecord } from '@/types/boards'
import { getBoardHistory } from '@/utils/chess/position'

type Props = { board: BoardRecord; onCursor: (cursor: number) => void; compact?: boolean }

export const MoveHistory = ({ board, onCursor, compact = false }: Props) => {
  const history = useMemo(() => getBoardHistory(board), [board])

  const { colors } = useAppTheme()

  const strip = useRef<ScrollView>(null)
  const layouts = useRef(new Map<number, { x: number; width: number }>())
  const viewportWidth = useRef(0)
  const contentWidth = useRef(0)

  const cursor = board.cursor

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
  }, [scrollToCurrent, history])

  const whiteMoves = history.filter(move => move.ply % 2 === 1)

  if (compact) {
    const moves = [{ ply: 0, san: 'Start', visible: true }, ...history]

    return (
      <ScrollView
        ref={strip}
        testID='compact-history-strip'
        horizontal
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
            <Button
              testID={move.ply === 0 ? 'compact-history-start' : `compact-history-${move.ply}`}
              mode={cursor === move.ply ? 'contained-tonal' : 'text'}
              textColor={move.visible ? colors.onSurface : colors.onSurfaceVariant}
              buttonColor={cursor === move.ply ? colors.elevation.level2 : undefined}
              style={{ borderRadius: Dimens.layout.cornerRadius / 2 }}
              labelStyle={{ fontSize: 16, fontWeight: cursor === move.ply ? '700' : '500' }}
              onPress={() => onCursor(move.ply)}
            >
              {move.ply % 2 === 1 ? `${Math.ceil(move.ply / 2)}. ` : ''}

              {move.san}
            </Button>
          </View>
        ))}
      </ScrollView>
    )
  }

  return (
    <View>
      <Button
        testID='history-start'
        mode={board.cursor === 0 ? 'contained-tonal' : 'text'}
        onPress={() => onCursor(0)}
      >
        Starting position
      </Button>

      {history.length === 0 && (
        <EmptyView
          title='No moves yet'
          description='Play a move on the board to start its history.'
        />
      )}

      {whiteMoves.map(white => (
        <View key={white.ply} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ width: 36, textAlign: 'center' }}>{Math.ceil(white.ply / 2)}.</Text>

          {[white, history[white.ply]].map((move, index) => (
            <View key={index} style={{ flex: 1, minWidth: 0 }}>
              {move && (
                <Button
                  testID={`history-${move.ply}`}
                  mode={board.cursor === move.ply ? 'contained-tonal' : 'text'}
                  textColor={move.visible ? colors.onSurface : colors.onSurfaceVariant}
                  onPress={() => onCursor(move.ply)}
                >
                  {move.san}
                </Button>
              )}
            </View>
          ))}
        </View>
      ))}
    </View>
  )
}
