import { View } from 'react-native'

import VectorIcon from '@/components/common/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import type { BoardOrientation, BoardPosition } from '@/types/boards'
import { orientationToColor } from '@/utils/chess/board/orientation'
import { squarePlacement } from '@/utils/chess/review/reviewPresentation'

type Props = {
  position: Pick<BoardPosition, 'checkmate' | 'squares' | 'turn'>
  orientation: BoardOrientation
  size?: number
}

const CheckmateBadges = ({ position, orientation, size = 24 }: Props) => {
  const { colors } = useAppTheme()

  if (!position.checkmate) {
    return null
  }

  const kings = position.squares.filter(piece => piece.type === 'k')
  const losingColor = orientationToColor(position.turn)

  return (
    <View
      pointerEvents='none'
      style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 }}
    >
      {kings.map(king => {
        const winner = king.color !== losingColor

        return (
          <View
            key={king.square}
            style={{
              position: 'absolute',
              ...squarePlacement(king.square, orientation),
              width: '12.5%',
              height: '12.5%',
              alignItems: 'flex-end',
            }}
          >
            <View
              style={{
                width: size,
                height: size,
                borderRadius: size / 2,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: winner ? colors.primary : colors.errorContainer,
              }}
            >
              <View style={winner ? undefined : { transform: [{ rotate: '90deg' }] }}>
                <VectorIcon
                  name={winner ? 'crown' : 'chess-king'}
                  size={size * 0.75}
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

export default CheckmateBadges
