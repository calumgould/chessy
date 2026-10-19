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
  iconColor?: string
}

type Props = {
  status: string
  cursor: number
  lastPly: number
  onCursor: (cursor: number, jump?: boolean) => void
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
      onPress: () => onCursor(0, true),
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
      disabled: onTogglePlayback ? lastPly === 0 : !canPlaySuggestedMove,
      onPress: onTogglePlayback ?? onPlaySuggestedMove,
      iconColor: colors.onPrimary,
    },
    {
      icon: 'chevron-right',
      id: 'redo-move',
      disabled: cursor === lastPly,
      onPress: () => onCursor(cursor + 1),
    },
    {
      icon: 'skip-next',
      id: 'history-last',
      disabled: cursor === lastPly,
      onPress: () => onCursor(lastPly, true),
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
        columnGap: Dimens.margin.small,
        rowGap: Dimens.margin.small,
        paddingTop: Dimens.padding.small,
        paddingBottom: Dimens.padding.large,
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
            variant={control.id === 'play-suggested-move' ? 'raised' : undefined}
            style={{
              margin: 0,
              marginHorizontal: control.id === 'play-suggested-move' ? Dimens.margin.small / 2 : 0,
            }}
            icon={({ size, color }) => <VectorIcon name={control.icon} size={size} color={color} />}
          />
        ))}
      </View>
    </View>
  )
}

export default HistoryControls
