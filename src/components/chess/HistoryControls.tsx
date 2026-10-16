import { View } from 'react-native'
import { IconButton, Text } from 'react-native-paper'

import { VectorIcon } from '@/components/common/VectorIcon'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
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
}

export const HistoryControls = ({
  status,
  cursor,
  length,
  onCursor,
  onFlip,
  canPlaySuggestedMove,
  onPlaySuggestedMove,
}: Props) => {
  const { colors } = useAppTheme()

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
      icon: 'play',
      id: 'play-suggested-move',
      disabled: !canPlaySuggestedMove,
      onPress: onPlaySuggestedMove,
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
        paddingVertical: Dimens.spacing.small,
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
              control.id === 'play-suggested-move' && {
                borderRadius: Dimens.layout.cornerRadius / 2,
                marginHorizontal: Dimens.spacing.small / 2,
                borderTopWidth: control.disabled ? 0 : 1,
                borderTopColor: colors.onPrimaryContainer,
                borderBottomWidth: control.disabled ? 0 : 3,
                borderBottomColor: colors.primaryEdge,
                boxShadow: control.disabled
                  ? []
                  : [
                      {
                        offsetX: 0,
                        offsetY: 3,
                        blurRadius: 4,
                        color: colors.surfaceInset,
                      },
                    ],
              },
            ]}
            icon={({ size, color }) => <VectorIcon name={control.icon} size={size} color={color} />}
          />
        ))}
      </View>
    </View>
  )
}
