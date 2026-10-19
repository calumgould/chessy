import { ScrollView } from 'react-native-gesture-handler'
import { Dialog, Portal } from 'react-native-paper'

import Button from '@/components/common/Button'
import type { Promotion } from '@/types/boards'

type Props = {
  visible: boolean
  onPromote: (piece: Promotion) => void
  onCancel: () => void
}

const PromotionDialog = ({ visible, onPromote, onCancel }: Props) => {
  return (
    <Portal>
      <Dialog visible={visible} onDismiss={onCancel} testID='promotion-dialog'>
        <Dialog.Title>Choose a promotion</Dialog.Title>

        <Dialog.ScrollArea>
          <ScrollView showsVerticalScrollIndicator={false} showsHorizontalScrollIndicator={false}>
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

export default PromotionDialog
