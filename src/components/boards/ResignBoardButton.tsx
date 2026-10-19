import { useState } from 'react'
import { View } from 'react-native'
import { Dialog, Portal, Text } from 'react-native-paper'

import Button from '@/components/common/Button'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { BoardOrientation, BoardRecord, ResignInput } from '@/types/boards'
import { positionKey } from '@/utils/chess/board/position'
import { isGameCompleted } from '@/utils/chess/board/status'
import formatLabel from '@/utils/formatLabel'

const ResignBoardButton = ({ board }: { board: BoardRecord }) => {
  const { colors } = useAppTheme()

  const commands = useBoardCommands()
  const mutation = useDatabaseMutation()

  const [confirmation, setConfirmation] = useState<ResignInput | null>(null)

  const atEnd = board.cursor === board.moves.length
  const finished = isGameCompleted(board)

  const chooseSide = (resignedSide: BoardOrientation) => {
    mutation.clearError()
    setConfirmation({ boardId: board.id, positionKey: positionKey(board), resignedSide })
  }

  const confirm = () => {
    if (confirmation && mutation.run(() => commands.resignBoard(confirmation)).ok) {
      setConfirmation(null)
    }
  }

  if (finished) {
    return null
  }

  return (
    <View style={{ gap: Dimens.margin.small }}>
      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        <Button disabled={!atEnd} onPress={() => chooseSide('white')}>
          White resigns
        </Button>

        <Button disabled={!atEnd} onPress={() => chooseSide('black')}>
          Black resigns
        </Button>
      </View>

      {!atEnd && (
        <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
          Go to the last saved move to resign. All saved moves will be kept.
        </Text>
      )}

      <Portal>
        <Dialog visible={confirmation !== null} onDismiss={() => setConfirmation(null)}>
          <Dialog.Title>
            {confirmation ? `${formatLabel(confirmation.resignedSide)} resigns?` : 'Resign?'}
          </Dialog.Title>

          <Dialog.Content>
            <Text>
              {confirmation?.resignedSide === 'white' ? 'Black' : 'White'} wins. This ends the game
              and keeps all saved moves. You cannot undo resignation.
            </Text>

            {mutation.error && <Text style={{ color: colors.error }}>{mutation.error}</Text>}
          </Dialog.Content>

          <Dialog.Actions>
            <Button onPress={() => setConfirmation(null)}>Cancel</Button>

            <Button onPress={confirm}>Confirm resignation</Button>
          </Dialog.Actions>
        </Dialog>
      </Portal>
    </View>
  )
}

export default ResignBoardButton
