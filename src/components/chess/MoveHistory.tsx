import { useMemo } from 'react'
import { View } from 'react-native'
import { Button, Text } from 'react-native-paper'

import { MovePillStrip } from '@/components/chess/MovePillStrip'
import { EmptyView } from '@/components/common/EmptyView'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import type { BoardRecord } from '@/types/boards'
import { getBoardHistory } from '@/utils/chess/position'

type Props = { board: BoardRecord; onCursor: (cursor: number) => void; compact?: boolean }

export const MoveHistory = ({ board, onCursor, compact = false }: Props) => {
  const history = useMemo(() => getBoardHistory(board), [board])

  const { colors } = useAppTheme()

  const whiteMoves = history.filter(move => move.ply % 2 === 1)

  if (compact) {
    const moves = [{ ply: 0, san: 'Start', visible: true }, ...history]

    return <MovePillStrip moves={moves} cursor={board.cursor} onCursor={onCursor} />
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

      {history.length === 0 ? (
        <EmptyView
          title='No moves yet'
          description='Play a move on the board to start its history.'
        />
      ) : null}

      {whiteMoves.map(white => (
        <View key={white.ply} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ width: 36, textAlign: 'center' }}>{Math.ceil(white.ply / 2)}.</Text>

          {[white, history[white.ply]].map((move, index) => (
            <View key={index} style={{ flex: 1, minWidth: 0 }}>
              {move ? (
                <Button
                  testID={`history-${move.ply}`}
                  mode={board.cursor === move.ply ? 'contained-tonal' : 'text'}
                  textColor={move.visible ? colors.onSurface : colors.onSurfaceVariant}
                  onPress={() => onCursor(move.ply)}
                >
                  {move.san}
                </Button>
              ) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  )
}
