import type { ReactNode } from 'react'
import { View } from 'react-native'
import { Text } from 'react-native-paper'

import RaisedPanel from '@/components/common/RaisedPanel'
import VectorIcon from '@/components/common/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

const GameResultCard = ({
  title,
  winner,
  description,
  crowned,
  statusTestID,
  children,
}: {
  title: string
  winner: string
  description: string
  crowned: boolean
  statusTestID?: string
  children?: ReactNode
}) => {
  const theme = useAppTheme()
  const { colors } = theme

  return (
    <RaisedPanel>
      <View
        style={{
          alignItems: 'center',
          gap: Dimens.margin.small,
          paddingVertical: Dimens.padding.medium,
        }}
      >
        <VectorIcon
          name={crowned ? 'crown' : 'handshake'}
          size={48}
          color={crowned ? colors.primary : colors.onSurfaceVariant}
        />

        <View
          style={{
            alignItems: 'center',
            flexShrink: 1,
            gap: Dimens.margin.small,
          }}
        >
          <Text testID={statusTestID} variant='headlineSmall'>
            {title}
          </Text>

          <Text variant='titleMedium'>{winner}</Text>
        </View>

        {description ? (
          <Text
            variant='bodyMedium'
            style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}
          >
            {description}
          </Text>
        ) : null}

        {!children ? (
          <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}>
            Browse back through the moves to review the game.
          </Text>
        ) : null}
      </View>

      {children}
    </RaisedPanel>
  )
}

export default GameResultCard
