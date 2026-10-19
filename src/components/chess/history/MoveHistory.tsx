import { useMemo } from 'react'
import { View } from 'react-native'
import { Text } from 'react-native-paper'

import MovePillStrip from '@/components/chess/history/MovePillStrip'
import Button from '@/components/common/Button'
import EmptyView from '@/components/common/EmptyView'
import useAppTheme from '@/hooks/theme/useAppTheme'
import type { BoardRecord } from '@/types/boards'
import { getBoardHistory } from '@/utils/chess/board/position'
import { getMoveNumber } from '@/utils/chess/history/formatMoveLabel'
import { getMoveSide } from '@/utils/chess/history/ply'

type Props = {
  board: BoardRecord
  onCursor: (cursor: number, jump?: boolean) => void
  compact?: boolean
}

const MoveHistory = ({ board, onCursor, compact = false }: Props) => {
  const history = useMemo(() => getBoardHistory(board), [board])

  const { colors } = useAppTheme()

  const whiteMoves = history.filter(move => getMoveSide(move.ply) === 'white')

  if (compact) {
    const moves = [{ ply: 0, san: 'Start', visible: true }, ...history]

    return <MovePillStrip moves={moves} cursor={board.cursor} onCursor={onCursor} />
  }

  return (
    <View>
      <Button
        testID='history-start'
        mode={board.cursor === 0 ? 'contained-tonal' : 'text'}
        onPress={() => onCursor(0, true)}
      >
        Starting position
      </Button>

      {history.length === 0 ? (
        <EmptyView
          illustration='history'
          compact
          title='No moves yet'
          description='Play a move on the board to start its history.'
        />
      ) : null}

      {whiteMoves.map(white => (
        <View key={white.ply} style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Text style={{ width: 36, textAlign: 'center' }}>{getMoveNumber(white.ply)}.</Text>

          {[white, history[white.ply]].map((move, index) => (
            <View key={index} style={{ flex: 1, minWidth: 0 }}>
              {move ? (
                <Button
                  testID={`history-${move.ply}`}
                  mode={board.cursor === move.ply ? 'contained-tonal' : 'text'}
                  textColor={move.visible ? colors.onSurface : colors.onSurfaceVariant}
                  onPress={() => onCursor(move.ply, true)}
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

export default MoveHistory
