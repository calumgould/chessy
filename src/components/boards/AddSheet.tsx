import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { forwardRef, useRef } from 'react'
import { Text } from 'react-native-paper'

import { ActionListItem } from '@/components/common/ActionListItem'
import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { SheetModal } from '@/components/common/SheetModal'
import { useBoardCommands } from '@/hooks/data/useBoardCommands'
import { useBoardSummaries } from '@/hooks/data/useBoardSummaries'
import { useDatabaseMutation } from '@/hooks/data/useDatabaseMutation'
import { useAppTheme } from '@/hooks/theme/useAppTheme'

export const AddSheet = forwardRef<
  BottomSheetModal,
  { onSelected: (destination: 'board' | 'import') => void; onDismiss: () => void }
>(({ onSelected, onDismiss }, ref) => {
  const { colors } = useAppTheme()
  const summaries = useBoardSummaries()
  const commands = useBoardCommands()
  const mutation = useDatabaseMutation()
  const selected = useRef(false)

  const create = () => {
    if (selected.current || summaries.status !== 'ready') {
      return
    }

    selected.current = true

    if (mutation.run(() => commands.createBoard(`Board ${summaries.data.length + 1}`)).ok) {
      onSelected('board')
    } else {
      selected.current = false
    }
  }

  return (
    <SheetModal
      ref={ref}
      onDismiss={() => {
        selected.current = false
        onDismiss()
      }}
    >
      <Text variant='titleLarge'>Add</Text>

      {summaries.status !== 'ready' ? (
        <DatabaseReadStatus
          status={summaries.status}
          retry={summaries.retry}
          subject='your boards'
        />
      ) : null}

      {mutation.error ? <Text style={{ color: colors.error }}>{mutation.error}</Text> : null}

      <ActionListItem
        testID='add-new-board'
        label='New board'
        disabled={summaries.status !== 'ready'}
        rightItem={{ type: 'action', icon: 'chess-king', onPress: create }}
        showDivider
      />

      <ActionListItem
        testID='add-import-pgn'
        label='Import PGN'
        rightItem={{
          type: 'action',
          icon: 'file-import-outline',
          onPress: () => {
            if (!selected.current) {
              selected.current = true
              onSelected('import')
            }
          },
        }}
      />
    </SheetModal>
  )
})

AddSheet.displayName = 'AddSheet'
