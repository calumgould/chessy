import { View } from 'react-native'

import { VectorIcon } from '@/components/common/VectorIcon'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import type { BoardOrientation, BoardPosition } from '@/types/boards'

type Props = { position: BoardPosition; orientation: BoardOrientation }

export const CheckmateBadges = ({ position, orientation }: Props) => {
  const { colors } = useAppTheme()

  if (!position.checkmate) {
    return null
  }

  const kings = position.squares.filter(piece => piece.type === 'k')
  const losingColor = position.turn === 'white' ? 'w' : 'b'

  return (
    <View
      pointerEvents='none'
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility='no-hide-descendants'
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
    >
      {kings.map(king => {
        const file = king.square.charCodeAt(0) - 'a'.charCodeAt(0)
        const rank = Number(king.square[1]) - 1
        const column = orientation === 'white' ? file : 7 - file
        const row = orientation === 'white' ? 7 - rank : rank
        const winner = king.color !== losingColor

        return (
          <View
            key={king.square}
            style={{
              position: 'absolute',
              left: `${column * 12.5}%`,
              top: `${row * 12.5}%`,
              width: '12.5%',
              height: '12.5%',
              alignItems: 'flex-end',
            }}
          >
            <View
              style={{
                width: 24,
                height: 24,
                borderRadius: 12,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: winner ? colors.primary : colors.errorContainer,
              }}
            >
              <View style={winner ? undefined : { transform: [{ rotate: '90deg' }] }}>
                <VectorIcon
                  name={winner ? 'crown' : 'chess-king'}
                  size={18}
                  color={winner ? colors.onPrimary : colors.onErrorContainer}
                />
              </View>
            </View>
          </View>
        )
      })}
    </View>
  )
}
