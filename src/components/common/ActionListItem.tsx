import { View } from 'react-native'
import { RectButton } from 'react-native-gesture-handler'
import { Divider, RadioButton, Switch, Text } from 'react-native-paper'

import { VectorIcon } from '@/components/common/VectorIcon'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { VectorIconName } from '@/types/icons'

type ActionListItemProps = {
  label: string
  subtitle?: string
  disabled?: boolean
  testID?: string
  showDivider?: boolean
  rightItem:
    | { type: 'action'; icon: VectorIconName; onPress: () => void }
    | {
        type: 'radio'
        value: string
        selected: boolean
        onPress: () => void
      }
    | {
        type: 'switch'
        value: boolean
        onValueChange: (value: boolean) => void
        testID: string
      }
}

export const ActionListItem = ({
  label,
  subtitle,
  disabled = false,
  testID,
  showDivider,
  rightItem,
}: ActionListItemProps) => {
  const { colors } = useAppTheme()

  if (rightItem.type === 'action') {
    return (
      <View>
        <RectButton testID={testID} enabled={!disabled} onPress={rightItem.onPress}>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: Dimens.spacing.medium,
              paddingVertical: Dimens.spacing.medium,
            }}
          >
            <VectorIcon
              name={rightItem.icon}
              color={disabled ? colors.onSurfaceDisabled : colors.primary}
            />

            <View style={{ flex: 1, gap: Dimens.spacing.small / 2 }}>
              <Text
                variant='titleMedium'
                style={{ color: disabled ? colors.onSurfaceDisabled : colors.onSurface }}
              >
                {label}
              </Text>

              {subtitle ? <Text variant='bodySmall'>{subtitle}</Text> : null}
            </View>

            <VectorIcon name='chevron-right' color={colors.onSurfaceVariant} />
          </View>
        </RectButton>

        {showDivider ? <Divider /> : null}
      </View>
    )
  }

  const handlePress = () => {
    if (rightItem.type === 'radio') {
      rightItem.onPress()
    } else {
      rightItem.onValueChange(!rightItem.value)
    }
  }

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <RectButton
          testID={testID}
          enabled={!disabled}
          onPress={handlePress}
          style={{
            flex: 1,
            paddingVertical: Dimens.spacing.medium,
            paddingRight: Dimens.spacing.medium,
          }}
        >
          <Text
            variant='labelLarge'
            style={{ color: disabled ? colors.onSurfaceDisabled : colors.onSurface }}
          >
            {label}
          </Text>

          {subtitle ? (
            <Text
              variant='labelSmall'
              style={{
                color: disabled ? colors.onSurfaceDisabled : colors.onSurfaceVariant,
                marginTop: Dimens.spacing.small,
              }}
            >
              {subtitle}
            </Text>
          ) : null}
        </RectButton>

        {rightItem.type === 'radio' ? (
          <RadioButton
            value={rightItem.value}
            status={rightItem.selected ? 'checked' : 'unchecked'}
            disabled={disabled}
            onPress={rightItem.onPress}
            color={colors.primary}
            uncheckedColor={colors.onSurfaceVariant}
          />
        ) : (
          <Switch
            testID={rightItem.testID}
            value={rightItem.value}
            disabled={disabled}
            onValueChange={rightItem.onValueChange}
          />
        )}
      </View>

      {showDivider ? <Divider /> : null}
    </View>
  )
}
