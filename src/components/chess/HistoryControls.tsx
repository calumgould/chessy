import { View } from 'react-native'
import { IconButton, Text } from 'react-native-paper'

import { VectorIcon } from '@/components/common/VectorIcon'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import { raisedPrimaryPlayStyle } from '@/theme/recipes'
import type { VectorIconName } from '@/types/icons'

type HistoryControl = {
  icon: VectorIconName
  id: string
  disabled: boolean
  onPress: () => void
  iconColor?: string
}

type Props = {
  status: string
  cursor: number
  length: number
  onCursor: (cursor: number) => void
  onFlip: () => void
  canPlaySuggestedMove: boolean
  onPlaySuggestedMove: () => void
  onTogglePlayback?: () => void
  playing?: boolean
}

export const HistoryControls = ({
  status,
  cursor,
  length,
  onCursor,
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
      disabled: cursor === 0,
      onPress: () => onCursor(0),
    },
    {
      icon: 'chevron-left',
      id: 'undo-move',
      disabled: cursor === 0,
      onPress: () => onCursor(cursor - 1),
    },
    {
      icon: playing ? 'pause' : 'play',
      id: 'play-suggested-move',
      disabled: onTogglePlayback ? length === 0 : !canPlaySuggestedMove,
      onPress: onTogglePlayback ?? onPlaySuggestedMove,
      iconColor: colors.onPrimary,
    },
    {
      icon: 'chevron-right',
      id: 'redo-move',
      disabled: cursor === length,
      onPress: () => onCursor(cursor + 1),
    },
    {
      icon: 'skip-next',
      id: 'history-last',
      disabled: cursor === length,
      onPress: () => onCursor(length),
    },
    { icon: 'swap-vertical', id: 'flip-board', disabled: false, onPress: onFlip },
  ]

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        columnGap: Dimens.spacing.small,
        rowGap: Dimens.spacing.small,
        paddingTop: Dimens.spacing.small,
        paddingBottom: Dimens.spacing.large,
      }}
    >
      <Text
        variant='labelMedium'
        testID='position-status'
        style={{ color: colors.onSurfaceVariant, flexShrink: 1 }}
      >
        {status}
      </Text>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', marginLeft: 'auto' }}>
        {controls.map((control: HistoryControl) => (
          <IconButton
            key={control.id}
            testID={control.id}
            disabled={control.disabled}
            onPress={control.onPress}
            iconColor={control.iconColor}
            mode={control.id === 'play-suggested-move' ? 'contained' : undefined}
            containerColor={control.id === 'play-suggested-move' ? colors.primary : undefined}
            style={[
              { margin: 0 },
              control.id === 'play-suggested-move' &&
                raisedPrimaryPlayStyle(theme, control.disabled),
            ]}
            icon={({ size, color }) => <VectorIcon name={control.icon} size={size} color={color} />}
          />
        ))}
      </View>
    </View>
  )
}
