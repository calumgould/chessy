import { Pressable, View } from 'react-native'
import { Divider, RadioButton, Switch, Text } from 'react-native-paper'

import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'

type ActionListItemProps = {
  label: string
  subtitle?: string
  disabled?: boolean
  testID?: string
  showDivider?: boolean
  rightItem:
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
        <Pressable
          testID={testID}
          disabled={disabled}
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

          {subtitle && (
            <Text
              variant='labelSmall'
              style={{
                color: disabled ? colors.onSurfaceDisabled : colors.onSurfaceVariant,
                marginTop: Dimens.spacing.small,
              }}
            >
              {subtitle}
            </Text>
          )}
        </Pressable>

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

      {showDivider && <Divider />}
    </View>
  )
}
