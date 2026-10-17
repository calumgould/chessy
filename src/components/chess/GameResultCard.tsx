import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Surface, Text } from 'react-native-paper'

import { VectorIcon } from '@/components/common/VectorIcon'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import { raisedPanelStyle } from '@/theme/recipes'

export const GameResultCard = ({
  title,
  winner,
  description,
  crowned,
  compact = false,
  statusTestID,
  children,
}: {
  title: string
  winner: string
  description: string
  crowned: boolean
  compact?: boolean
  statusTestID?: string
  children?: ReactNode
}) => {
  const theme = useAppTheme()
  const { colors } = theme

  return (
    <Surface
      elevation={2}
      style={[
        raisedPanelStyle(theme),
        {
          padding: compact ? Dimens.spacing.small : Dimens.spacing.medium,
          gap: compact ? Dimens.spacing.small : Dimens.spacing.medium,
        },
      ]}
    >
      <View
        style={{
          alignItems: 'center',
          gap: Dimens.spacing.small,
          paddingVertical: compact ? 0 : Dimens.spacing.medium,
          flexDirection: compact ? 'row' : 'column',
        }}
      >
        <VectorIcon
          name={crowned ? 'crown' : 'handshake'}
          size={compact ? 32 : 48}
          color={crowned ? colors.primary : colors.onSurfaceVariant}
        />

        <View
          style={{
            alignItems: 'center',
            flexShrink: 1,
            gap: compact ? Dimens.spacing.small / 2 : Dimens.spacing.small,
          }}
        >
          <Text testID={statusTestID} variant={compact ? 'titleMedium' : 'headlineSmall'}>
            {title}
          </Text>

          <Text variant='titleMedium'>{winner}</Text>
        </View>

        {!compact ? (
          <Text
            variant='bodyMedium'
            style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}
          >
            {description}
          </Text>
        ) : null}

        {!compact && !children ? (
          <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>
            Browse back through the moves to review the game.
          </Text>
        ) : null}
      </View>

      {children}
    </Surface>
  )
}
