import type { ReactNode } from 'react'
import { View } from 'react-native'

import { Text, VectorIcon } from '@/components/ui'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardPlayers } from '@/types/boards'
import type { GameStatus } from '@/types/games'
import gamePlayersLabel from '@/utils/chess/game/gamePlayersLabel'
import listGameStatus from '@/utils/chess/game/listGameStatus'

type Props = {
  preview: ReactNode
  title: string
  fen: string
  gameStatus: GameStatus
  players?: Partial<BoardPlayers>
  updatedAt?: number
  moveDetail?: string
}

const BoardPreviewRow = ({
  preview,
  title,
  fen,
  gameStatus,
  players,
  updatedAt,
  moveDetail,
}: Props) => {
  const { colors } = useAppTheme()

  const status = gameStatus.finished ? listGameStatus(gameStatus, fen) : null
  const detail = gameStatus.reason === 'declared' ? null : status?.detail
  const playersLabel = gamePlayersLabel(players)

  let backgroundColor = colors.primaryContainer
  let textColor = colors.onPrimaryContainer

  if (gameStatus.finished && gameStatus.result === '1-0') {
    backgroundColor = colors.whiteWin
    textColor = colors.onWhiteWin
  } else if (gameStatus.finished && gameStatus.result === '0-1') {
    backgroundColor = colors.blackWin
    textColor = colors.onBlackWin
  }

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Dimens.margin.medium,
        padding: Dimens.padding.medium,
        backgroundColor: colors.surface,
        borderRadius: Dimens.radius.medium,
      }}
    >
      <View style={{ width: '40%', borderRadius: Dimens.radius.small, overflow: 'hidden' }}>
        {preview}
      </View>

      <View style={{ flex: 1, minWidth: 0, gap: Dimens.margin.small }}>
        <Text variant='titleMedium' numberOfLines={2} semibold style={{ color: colors.onSurface }}>
          {title}
        </Text>

        {status ? (
          <View
            style={{
              alignSelf: 'flex-start',
              borderRadius: Dimens.radius.small,
              paddingHorizontal: Dimens.padding.small,
              paddingVertical: Dimens.padding.small / 2,
              backgroundColor,
            }}
          >
            <Text variant='labelLarge' semibold style={{ color: textColor }}>
              {status.label}
            </Text>
          </View>
        ) : null}

        {playersLabel ? (
          <Text variant='bodySmall' tone='muted'>
            {playersLabel}
          </Text>
        ) : null}

        {updatedAt !== undefined ? (
          <Text variant='bodySmall' tone='muted'>
            {`Updated ${new Date(updatedAt).toLocaleDateString(undefined, {
              day: 'numeric',
              month: 'short',
              year: 'numeric',
            })}`}
          </Text>
        ) : null}

        {detail || moveDetail ? (
          <Text variant='bodySmall' tone='muted'>
            {[detail, moveDetail].filter(Boolean).join(' • ')}
          </Text>
        ) : null}
      </View>

      <VectorIcon name='chevron-right' color={colors.onSurfaceVariant} size={20} />
    </View>
  )
}

export default BoardPreviewRow
