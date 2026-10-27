import type { BottomSheetModal as GorhomBottomSheetModal } from '@gorhom/bottom-sheet'
import { forwardRef, useRef } from 'react'
import { View } from 'react-native'

import ActionListItem from '@/components/common/ActionListItem'
import BottomSheetModal from '@/components/common/bottom-sheet/BottomSheetModal'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useBoardSummaries from '@/hooks/data/useBoardSummaries'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'

const AddSheet = forwardRef<
  GorhomBottomSheetModal,
  {
    onSelected: (destination: 'board' | 'import' | 'review') => void
    reviewUnavailable: boolean
    onDismiss: () => void
    onPresentedChange: (presented: boolean) => void
  }
>(({ onSelected, reviewUnavailable, onDismiss, onPresentedChange }, ref) => {
  const summaries = useBoardSummaries()
  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()

  const selected = useRef(false)

  const create = () => {
    if (selected.current || summaries.status !== 'ready') {
      return
    }

    selected.current = true

    if (databaseMutation.run(() => commands.createBoard(`Board ${summaries.data.length + 1}`)).ok) {
      onSelected('board')
    } else {
      selected.current = false
    }
  }

  return (
    <BottomSheetModal
      ref={ref}
      baseProps={{
        onPresentedChange,
        onDismiss: () => {
          selected.current = false
          onDismiss()
        },
      }}
    >
      {summaries.status === 'error' ? (
        <ErrorView onRetry={summaries.retry} />
      ) : summaries.status !== 'ready' ? (
        <LoadingView />
      ) : (
        <View>
          <ActionListItem
            testID='add-new-board'
            label='New board'
            onPress={create}
            leftItem={{ type: 'icon', icon: 'chess-king' }}
            showChevron
            showDivider
          />

          <ActionListItem
            testID='add-import-pgn'
            label='Import PGN'
            onPress={() => {
              if (!selected.current) {
                selected.current = true
                onSelected('import')
              }
            }}
            leftItem={{ type: 'icon', icon: 'file-import-outline' }}
            showChevron
            showDivider
          />

          <ActionListItem
            testID='add-review-game'
            label='Review a game'
            disabled={reviewUnavailable}
            subtitle={reviewUnavailable ? 'No completed games to review' : undefined}
            onPress={() => {
              if (!selected.current && !reviewUnavailable) {
                selected.current = true
                onSelected('review')
              }
            }}
            leftItem={{ type: 'icon', icon: 'chess-knight' }}
            showChevron
          />
        </View>
      )}
    </BottomSheetModal>
  )
})

AddSheet.displayName = 'AddSheet'

export default AddSheet
