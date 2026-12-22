import type { ReactNode } from 'react'
import { ScrollView } from 'react-native-gesture-handler'
import { KeyboardAvoidingView } from 'react-native-keyboard-controller'
import { Dialog as PaperDialog } from 'react-native-paper'

import Button from '@/components/ui/actions/Button'
import useAppTheme from '@/hooks/theme/useAppTheme'

type Props = {
  title: string
  visible: boolean
  children: ReactNode
  onDismiss: () => void
  testID?: string
  cancelTestID?: string
  keyboardAvoiding?: boolean
  scrollable?: boolean
  confirm?: {
    label: string
    onPress: () => void
    disabled?: boolean
    destructive?: boolean
    testID?: string
  }
}

const Dialog = ({
  title,
  visible,
  children,
  onDismiss,
  testID,
  cancelTestID,
  keyboardAvoiding,
  scrollable,
  confirm,
}: Props) => {
  const { colors } = useAppTheme()

  const dialog = (
    <PaperDialog visible={visible} onDismiss={onDismiss} testID={testID}>
      <PaperDialog.Title>{title}</PaperDialog.Title>

      {scrollable ? (
        <PaperDialog.ScrollArea>
          <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}>
            {children}
          </ScrollView>
        </PaperDialog.ScrollArea>
      ) : (
        <PaperDialog.Content>{children}</PaperDialog.Content>
      )}

      <PaperDialog.Actions>
        <Button testID={cancelTestID} onPress={onDismiss}>
          Cancel
        </Button>

        {confirm ? (
          <Button
            testID={confirm.testID}
            disabled={confirm.disabled}
            mode={confirm.destructive ? 'text' : undefined}
            textColor={confirm.destructive ? colors.error : undefined}
            onPress={confirm.onPress}
          >
            {confirm.label}
          </Button>
        ) : null}
      </PaperDialog.Actions>
    </PaperDialog>
  )

  return keyboardAvoiding ? (
    <KeyboardAvoidingView
      behavior='height'
      enabled={visible}
      pointerEvents='box-none'
      style={{ flex: 1 }}
    >
      {dialog}
    </KeyboardAvoidingView>
  ) : (
    dialog
  )
}

export default Dialog
