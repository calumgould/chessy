import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Text } from 'react-native-paper'

import RaisedPanel from '@/components/common/RaisedPanel'
import VectorIcon from '@/components/common/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardPlayers } from '@/types/boards'
import type { GameStatus } from '@/types/games'
import gamePlayersLabel from '@/utils/chess/game/gamePlayersLabel'
import { getGameResultLabel } from '@/utils/chess/game/gameResultDescription'

const GameResultCard = ({
  title,
  result,
  description,
  players,
  crowned,
  statusTestID,
  children,
}: {
  title: string
  result: GameStatus['result']
  description: string
  players?: Partial<BoardPlayers>
  crowned: boolean
  statusTestID?: string
  children?: ReactNode
}) => {
  const theme = useAppTheme()

  const { colors, fonts } = theme

  const playersLabel = gamePlayersLabel(players)

  const backgroundColor =
    result === '1-0'
      ? colors.whiteWin
      : result === '0-1'
        ? colors.blackWin
        : colors.primaryContainer

  const textColor =
    result === '1-0'
      ? colors.onWhiteWin
      : result === '0-1'
        ? colors.onBlackWin
        : colors.onPrimaryContainer

  return (
    <RaisedPanel>
      <View style={{ gap: Dimens.margin.small }}>
        <View
          style={{
            flexDirection: 'row',
            flexWrap: 'wrap',
            alignItems: 'center',
            gap: Dimens.margin.small,
          }}
        >
          <View
            style={{
              flex: 1,
              minWidth: 0,
              flexDirection: 'row',
              alignItems: 'center',
              gap: Dimens.margin.small,
            }}
          >
            <VectorIcon
              name={crowned ? 'crown' : 'handshake'}
              size={24}
              color={crowned ? colors.primary : colors.onSurfaceVariant}
            />

            <Text testID={statusTestID} variant='titleMedium' style={{ flexShrink: 1 }}>
              {title}
            </Text>
          </View>

          <View
            style={{
              borderRadius: Dimens.radius.small,
              paddingHorizontal: Dimens.padding.small,
              paddingVertical: Dimens.padding.small / 2,
              backgroundColor,
            }}
          >
            <Text variant='labelLarge' style={{ fontWeight: '600', color: textColor }}>
              {getGameResultLabel(result)}
            </Text>
          </View>
        </View>

        {playersLabel ? (
          <View
            style={{
              flexDirection: 'row',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: Dimens.margin.small,
            }}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                flexShrink: 1,
                gap: Dimens.margin.small / 2,
              }}
            >
              <Text
                style={{
                  fontSize: fonts.bodyMedium.fontSize * 1.35,
                  lineHeight: fonts.bodyMedium.lineHeight,
                  fontWeight: '400',
                  color: colors.onSurfaceVariant,
                }}
              >
                ♚
              </Text>

              <Text variant='bodyMedium' style={{ color: colors.onSurfaceVariant, flexShrink: 1 }}>
                {players?.whitePlayer || 'White'}
              </Text>
            </View>

            <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
              vs
            </Text>

            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                flexShrink: 1,
                gap: Dimens.margin.small / 2,
              }}
            >
              <Text
                style={{
                  fontSize: fonts.bodyMedium.fontSize * 1.35,
                  lineHeight: fonts.bodyMedium.lineHeight,
                  fontWeight: '400',
                  color: colors.onSurfaceVariant,
                }}
              >
                ♔
              </Text>

              <Text variant='bodyMedium' style={{ color: colors.onSurfaceVariant, flexShrink: 1 }}>
                {players?.blackPlayer || 'Black'}
              </Text>
            </View>
          </View>
        ) : null}

        {description ? (
          <Text variant='bodyMedium' style={{ color: colors.onSurfaceVariant }}>
            {description}
          </Text>
        ) : null}

        {!children ? (
          <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
            Browse back through the moves to review the game.
          </Text>
        ) : null}
      </View>

      {children}
    </RaisedPanel>
  )
}

export default GameResultCard
