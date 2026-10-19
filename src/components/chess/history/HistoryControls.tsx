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
  label: string
  disabled: boolean
  onPress: () => void
}

type Props = {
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
      label: 'First move',
      disabled: playing || cursor === 0,
      onPress: () => onCursor(0, true),
    },
    {
      icon: 'chevron-left',
      id: 'undo-move',
      label: 'Previous move',
      disabled: playing || cursor === 0,
      onPress: () => (onStep ? onStep(-1) : onCursor(cursor - 1)),
    },
    {
      icon: playing ? 'pause' : 'play',
      id: 'play-suggested-move',
      label: onTogglePlayback ? (playing ? 'Pause playback' : 'Play moves') : 'Play suggested move',
      disabled: onTogglePlayback ? lastPly === 0 : !canPlaySuggestedMove,
      onPress: onTogglePlayback ?? onPlaySuggestedMove,
    },
    {
      icon: 'chevron-right',
      id: 'redo-move',
      label: 'Next move',
      disabled: playing || cursor === lastPly,
      onPress: () => (onStep ? onStep(1) : onCursor(cursor + 1)),
    },
    {
      icon: 'skip-next',
      id: 'history-last',
      label: 'Last move',
      disabled: playing || cursor === lastPly,
      onPress: () => onCursor(lastPly, true),
    },
    {
      icon: 'swap-vertical',
      id: 'flip-board',
      label: 'Flip board',
      disabled: playing,
      onPress: onFlip,
    },
  ]

  return (
    <View
      style={{
        width: '100%',
        gap: Dimens.margin.small,
        paddingTop: Dimens.padding.small,
        paddingBottom: Dimens.padding.large,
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
              accessibilityLabel={control.label}
              disabled={control.disabled}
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
