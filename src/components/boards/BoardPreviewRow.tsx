import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Text } from 'react-native-paper'

import VectorIcon from '@/components/common/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { GameStatus } from '@/types/games'
import listGameStatus from '@/utils/chess/game/listGameStatus'

type Props = {
  preview: ReactNode
  title: string
  fen: string
  gameStatus: GameStatus
  moveDetail?: string
}

const BoardPreviewRow = ({ preview, title, fen, gameStatus, moveDetail }: Props) => {
  const { colors } = useAppTheme()
  const status = listGameStatus(gameStatus, fen)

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
        <Text variant='titleMedium' style={{ color: colors.onSurface, fontWeight: '800' }}>
          {title}
        </Text>

        <View
          style={{
            alignSelf: 'flex-start',
            borderRadius: Dimens.radius.small,
            paddingHorizontal: Dimens.padding.small,
            paddingVertical: Dimens.padding.small / 2,
            backgroundColor: status.inCheck ? colors.errorContainer : colors.primaryContainer,
          }}
        >
          <Text
            variant='labelLarge'
            style={{
              fontWeight: '700',
              color: status.inCheck ? colors.onErrorContainer : colors.onPrimaryContainer,
            }}
          >
            {status.label}
          </Text>
        </View>

        {status.detail || moveDetail ? (
          <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
            {[status.detail, moveDetail].filter(Boolean).join('\n')}
          </Text>
        ) : null}
      </View>

      <VectorIcon name='chevron-right' color={colors.primary} size={20} />
    </View>
  )
}

export default BoardPreviewRow
