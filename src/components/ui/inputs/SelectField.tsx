import { useState } from 'react'
import { Menu } from 'react-native-paper'

import ActionListItem from '@/components/ui/actions/ActionListItem'
import type { VectorIconName } from '@/types/icons'

type Props<Value extends string> = {
  label: string
  icon: VectorIconName
  value: Value
  labels: Record<Value, string>
  options: readonly Value[]
  onChange: (value: Value) => void
  optionTestID?: (value: Value) => string
}

const SelectField = <Value extends string>({
  label,
  icon,
  value,
  labels,
  options,
  onChange,
  optionTestID,
}: Props<Value>) => {
  const [visible, setVisible] = useState(false)

  return (
    <Menu
      visible={visible}
      onDismiss={() => setVisible(false)}
      anchorPosition='bottom'
      anchor={
        <ActionListItem
          label={label}
          leftItem={{ type: 'icon', icon }}
          rightItem={{ type: 'dropdown', value: labels[value] }}
          onPress={() => setVisible(true)}
        />
      }
    >
      {options.map((option) => (
        <Menu.Item
          key={option}
          testID={optionTestID?.(option)}
          title={labels[option]}
          trailingIcon={value === option ? 'check' : undefined}
          onPress={() => {
            setVisible(false)
            onChange(option)
          }}
        />
      ))}
    </Menu>
  )
}

export default SelectField
