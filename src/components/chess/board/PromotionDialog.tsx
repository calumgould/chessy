import { Button, Dialog, Portal } from '@/components/ui'
import type { Promotion } from '@/types/boards'

type Props = {
  visible: boolean
  onPromote: (piece: Promotion) => void
  onCancel: () => void
}

const PromotionDialog = ({ visible, onPromote, onCancel }: Props) => (
  <Portal>
    <Dialog
      title='Choose a promotion'
      visible={visible}
      onDismiss={onCancel}
      testID='promotion-dialog'
      cancelTestID='promotion-cancel'
      scrollable
    >
      {(['q', 'r', 'b', 'n'] as const).map((piece) => (
        <Button key={piece} testID={`promote-${piece}`} onPress={() => onPromote(piece)}>
          {{ q: 'Queen', r: 'Rook', b: 'Bishop', n: 'Knight' }[piece]}
        </Button>
      ))}
    </Dialog>
  </Portal>
)

export default PromotionDialog
