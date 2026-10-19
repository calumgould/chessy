import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { forwardRef } from 'react'
import { Text } from 'react-native-paper'

import ActionListItem from '@/components/common/ActionListItem'
import BottomSheetScrollModal from '@/components/common/bottom-sheet/BottomSheetScrollModal'
import EmptyView from '@/components/common/EmptyView'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import type { ReviewGameSummary } from '@/types/games'

const ReviewGamePickerModal = forwardRef<
  BottomSheetModal,
  {
    games: ReviewGameSummary[]
    loading: boolean
    retry?: () => void
    onSelect: (boardId: string) => void
    onPresentedChange: (presented: boolean) => void
    onDismiss: () => void
  }
>(({ games, loading, retry, onSelect, onPresentedChange, onDismiss }, ref) => {
  return (
    <BottomSheetScrollModal ref={ref} baseProps={{ onPresentedChange, onDismiss }}>
      <Text variant='titleLarge'>Review a game</Text>

      {retry ? (
        <ErrorView onRetry={retry} />
      ) : loading ? (
        <LoadingView />
      ) : games.length === 0 ? (
        <EmptyView illustration='review' compact title='No completed games to review.' />
      ) : (
        games.map((game, index) => (
          <ActionListItem
            key={game.id}
            label={game.name}
            showDivider={index < games.length - 1}
            onPress={() => onSelect(game.id)}
            leftItem={{ type: 'icon', icon: 'chess-knight' }}
            showChevron
          />
        ))
      )}
    </BottomSheetScrollModal>
  )
})

ReviewGamePickerModal.displayName = 'ReviewGamePickerModal'

export default ReviewGamePickerModal
