import { ScrollView } from 'react-native-gesture-handler'
import { Button, Dialog, Portal, Text } from 'react-native-paper'

import { useAppTheme } from '@/hooks/theme/useAppTheme'
import type { Promotion } from '@/types/boards'

type Props = {
  visible: boolean
  error: string | null
  onPromote: (piece: Promotion) => void
  onCancel: () => void
}

export const PromotionDialog = ({ visible, error, onPromote, onCancel }: Props) => {
  const { colors } = useAppTheme()

  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onCancel} testID='promotion-dialog'>
        <Dialog.Title>Choose a promotion</Dialog.Title>

        {error && (
          <Dialog.Content>
            <Text accessibilityRole='alert' style={{ color: colors.error }}>
              {error}
            </Text>
          </Dialog.Content>
        )}

        <Dialog.ScrollArea>
          <ScrollView>
            {(['q', 'r', 'b', 'n'] as const).map(piece => (
              <Button key={piece} testID={`promote-${piece}`} onPress={() => onPromote(piece)}>
                {{ q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' }[piece]}
              </Button>
            ))}
          </ScrollView>
        </Dialog.ScrollArea>

        <Dialog.Actions>
          <Button testID='promotion-cancel' onPress={onCancel}>
            Cancel
          </Button>
        </Dialog.Actions>
      </Dialog>
    </Portal>
  )
}
