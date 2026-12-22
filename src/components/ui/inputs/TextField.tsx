import { BottomSheetTextInput } from '@gorhom/bottom-sheet'
import { TextInput, type TextInputProps } from 'react-native-paper'

type Props = Pick<
  TextInputProps,
  | 'autoCapitalize'
  | 'autoCorrect'
  | 'autoFocus'
  | 'contentStyle'
  | 'disabled'
  | 'editable'
  | 'multiline'
  | 'selectTextOnFocus'
  | 'style'
  | 'submitBehavior'
  | 'testID'
> & {
  label: string
  value: string
  onChangeText: (value: string) => void
  inSheet?: boolean
}

const TextField = ({ inSheet, ...props }: Props) => (
  <TextInput
    {...props}
    mode='outlined'
    render={inSheet ? (inputProps) => <BottomSheetTextInput {...inputProps} /> : undefined}
  />
)

export default TextField
