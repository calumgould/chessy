import { View } from 'react-native'
import { Divider, RadioButton, Switch, Text, TouchableRipple } from 'react-native-paper'

import VectorIcon from '@/components/ui/icons/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { VectorIconName } from '@/types/icons'

type SideItem =
  | { type: 'icon'; icon: VectorIconName }
  | { type: 'dropdown'; value: string }
  | {
      type: 'radio'
      value: string
      status: 'checked' | 'unchecked'
      onPress: () => void
    }
  | {
      type: 'switch'
      value: boolean
      onValueChange: (value: boolean) => void
      testID: string
    }

type ActionListItemProps = {
  label: string
  subtitle?: string
  onPress?: () => void
  disabled?: boolean
  testID?: string
  showDivider?: boolean
  showChevron?: boolean
  leftItem?: Extract<SideItem, { type: 'icon' }>
  rightItem?: Exclude<SideItem, { type: 'icon' }>
}

const ActionListItem = ({
  label,
  subtitle,
  onPress,
  disabled = false,
  testID,
  showDivider,
  showChevron,
  leftItem,
  rightItem,
}: ActionListItemProps) => {
  const { colors } = useAppTheme()

  const handlePress =
    onPress ??
    (rightItem?.type === 'switch' ? () => rightItem.onValueChange(!rightItem.value) : undefined)

  const renderItem = (item?: SideItem) => {
    switch (item?.type) {
      case 'icon':
        return (
          <VectorIcon
            name={item.icon}
            color={disabled ? colors.onSurfaceDisabled : colors.onSurfaceVariant}
          />
        )
      case 'dropdown':
        return (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: Dimens.margin.small,
              flexShrink: 1,
            }}
          >
            <Text
              variant='labelLarge'
              style={{
                color: disabled ? colors.onSurfaceDisabled : colors.onSurfaceVariant,
                flexShrink: 1,
              }}
            >
              {item.value}
            </Text>

            <VectorIcon
              name='chevron-down'
              color={disabled ? colors.onSurfaceDisabled : colors.onSurfaceVariant}
            />
          </View>
        )
      case 'radio':
        return (
          <RadioButton
            value={item.value}
            status={item.status}
            disabled={disabled}
            onPress={item.onPress}
            color={colors.primary}
            uncheckedColor={colors.onSurfaceVariant}
          />
        )
      case 'switch':
        return (
          <Switch
            testID={item.testID}
            style={{ alignSelf: 'center' }}
            value={item.value}
            disabled={disabled}
            onValueChange={item.onValueChange}
          />
        )
      default:
        return null
    }
  }

  return (
    <View>
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <TouchableRipple
          testID={testID}
          disabled={disabled}
          onPress={handlePress}
          style={{ flex: 1 }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: Dimens.margin.medium,
              paddingVertical:
                subtitle && !rightItem ? Dimens.padding.small : Dimens.padding.medium,
              paddingRight: rightItem && rightItem.type !== 'dropdown' ? Dimens.padding.medium : 0,
            }}
          >
            {renderItem(leftItem)}

            <View style={{ flex: 1 }}>
              <Text
                variant={rightItem ? 'labelLarge' : 'titleMedium'}
                style={{ color: disabled ? colors.onSurfaceDisabled : colors.onSurface }}
              >
                {label}
              </Text>

              {subtitle ? (
                <Text
                  variant={rightItem ? 'labelSmall' : 'bodySmall'}
                  style={
                    rightItem
                      ? {
                          color: disabled ? colors.onSurfaceDisabled : colors.onSurfaceVariant,
                          marginTop: Dimens.margin.small,
                        }
                      : { marginTop: Dimens.margin.small / 2 }
                  }
                >
                  {subtitle}
                </Text>
              ) : null}
            </View>

            {rightItem?.type === 'dropdown' ? renderItem(rightItem) : null}

            {showChevron ? (
              <VectorIcon name='chevron-right' color={colors.onSurfaceVariant} />
            ) : null}
          </View>
        </TouchableRipple>

        {rightItem?.type !== 'dropdown' ? renderItem(rightItem) : null}
      </View>

      {showDivider ? <Divider /> : null}
    </View>
  )
}

export default ActionListItem
