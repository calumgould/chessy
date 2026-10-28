import { View } from 'react-native'
import { Text } from 'react-native-paper'

import IconButton from '@/components/common/IconButton'
import VectorIcon from '@/components/common/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { VectorIconName } from '@/types/icons'

type HistoryControl = {
  icon: VectorIconName
  id: string
  disabled: boolean
  onPress: () => void
}

type Props = {
  compact?: boolean
  disabled?: boolean
  status: string
  cursor: number
  lastPly: number
  onCursor: (cursor: number, jump?: boolean) => void
  onStep?: (direction: -1 | 1) => void
  onFlip: () => void
  canPlaySuggestedMove: boolean
  onPlaySuggestedMove: () => void
  onTogglePlayback?: () => void
  playing?: boolean
}

const HistoryControls = ({
  compact = false,
  disabled = false,
  status,
  cursor,
  lastPly,
  onCursor,
  onStep,
  onFlip,
  canPlaySuggestedMove,
  onPlaySuggestedMove,
  onTogglePlayback,
  playing = false,
}: Props) => {
  const theme = useAppTheme()
  const { colors } = theme

  const controls: HistoryControl[] = [
    {
      icon: 'skip-previous',
      id: 'history-first',
      disabled: playing || cursor === 0,
      onPress: () => onCursor(0, true),
    },
    {
      icon: 'chevron-left',
      id: 'undo-move',
      disabled: playing || cursor === 0,
      onPress: () => (onStep ? onStep(-1) : onCursor(cursor - 1)),
    },
    {
      icon: playing ? 'pause' : 'play',
      id: 'play-suggested-move',
      disabled: onTogglePlayback ? lastPly === 0 : !canPlaySuggestedMove,
      onPress: onTogglePlayback ?? onPlaySuggestedMove,
    },
    {
      icon: 'chevron-right',
      id: 'redo-move',
      disabled: playing || cursor === lastPly,
      onPress: () => (onStep ? onStep(1) : onCursor(cursor + 1)),
    },
    {
      icon: 'skip-next',
      id: 'history-last',
      disabled: playing || cursor === lastPly,
      onPress: () => onCursor(lastPly, true),
    },
    {
      icon: 'swap-vertical',
      id: 'flip-board',
      disabled: playing,
      onPress: onFlip,
    },
  ]

  return (
    <View
      style={{
        width: '100%',
        gap: compact ? Dimens.margin.small / 2 : Dimens.margin.small,
        paddingTop: compact ? 0 : Dimens.padding.small,
        paddingBottom: compact ? 0 : Dimens.padding.large,
      }}
    >
      {status ? (
        <Text
          variant='labelMedium'
          testID='position-status'
          style={{ color: colors.onSurfaceVariant }}
        >
          {status}
        </Text>
      ) : null}

      <View style={{ flexDirection: 'row', width: '100%', gap: Dimens.margin.small / 2 }}>
        {controls.map((control: HistoryControl) => {
          const primary = control.id === 'play-suggested-move'

          return (
            <IconButton
              key={control.id}
              testID={control.id}
              disabled={disabled || control.disabled}
              onPress={control.onPress}
              containerColor={primary ? colors.primary : colors.elevation.level2}
              iconColor={primary ? colors.onPrimary : colors.onSurface}
              variant='raised'
              style={{
                flex: 1,
                height: 48,
                margin: 0,
                borderTopColor: primary ? colors.onPrimaryContainer : colors.outlineVariant,
              }}
              icon={({ size, color }) => (
                <VectorIcon name={control.icon} size={size} color={color} />
              )}
            />
          )
        })}
      </View>
    </View>
  )
}

export default HistoryControls
