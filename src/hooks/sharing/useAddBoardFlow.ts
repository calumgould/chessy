import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { type ComponentProps, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import type AddSheet from '@/components/modals/AddSheet'
import type ImportPgnSheet from '@/components/modals/ImportPgnSheet'
import type ReviewGamePickerModal from '@/components/modals/ReviewGamePickerModal'
import useImportFlow from '@/hooks/sharing/useImportFlow'
import type { SharedPgnDraft } from '@/types/sharing'

const useAddBoardFlow = ({
  ready,
  incoming,
  onShareDismissed,
  openBoard,
  openReview,
  reviewGames,
  reviewsReady,
  retryReviews,
}: {
  ready: boolean
  incoming: SharedPgnDraft | null
  onShareDismissed: (id: string) => void
  openBoard: () => void
  openReview: (boardId: string) => void
  reviewGames: ComponentProps<typeof ReviewGamePickerModal>['games']
  reviewsReady: boolean
  retryReviews?: () => void
}) => {
  const sheet = useRef<BottomSheetModal>(null)
  const importSheet = useRef<BottomSheetModal>(null)
  const reviewSheet = useRef<BottomSheetModal>(null)
  const reviewPresented = useRef(false)
  const closeReviewRequested = useRef(false)
  const selectedReview = useRef<string | null>(null)
  const addPresented = useRef(false)
  const importPresented = useRef(false)
  const closeAddRequested = useRef(false)
  const closeImportRequested = useRef(false)
  const presentation = useRef<'add' | 'manual' | 'shared' | 'review' | null>(null)

  const [foreground, setForeground] = useState(AppState.currentState === 'active')

  const flow = useImportFlow(incoming, ready && foreground, onShareDismissed)

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        selectedReview.current = null
      }

      setForeground(state === 'active')
    })

    return () => subscription.remove()
  }, [])

  useEffect(() => {
    if (!ready || !foreground || flow.mode === 'idle' || presentation.current === flow.mode) {
      return
    }

    if (flow.mode === 'add' && sheet.current) {
      presentation.current = flow.mode
      sheet.current.present()
    } else if ((flow.mode === 'manual' || flow.mode === 'shared') && importSheet.current) {
      presentation.current = flow.mode
      importSheet.current.present()
    } else if (flow.mode === 'review' && reviewSheet.current) {
      presentation.current = flow.mode
      reviewSheet.current.present()
    }
  }, [flow.mode, ready, foreground])

  const closeImport = () => {
    closeImportRequested.current = true

    if (importPresented.current) {
      importSheet.current?.dismiss()
    }
  }

  const addSheetProps: ComponentProps<typeof AddSheet> = {
    ref: sheet,
    reviewUnavailable: reviewsReady && reviewGames.length === 0,
    onPresentedChange: presented => {
      addPresented.current = presented

      if (presented && closeAddRequested.current) {
        sheet.current?.dismiss()
      }
    },
    onSelected: destination => {
      if (
        (destination === 'review' && reviewsReady && reviewGames.length === 0) ||
        !flow.selectAdd(destination)
      ) {
        return
      }

      closeAddRequested.current = true

      if (addPresented.current) {
        sheet.current?.dismiss()
      }
    },
    onDismiss: () => {
      if (presentation.current !== 'add') {
        return
      }

      presentation.current = null
      closeAddRequested.current = false

      if (flow.dismissAdd() === 'board') {
        openBoard()
      }
    },
  }

  const importSheetProps: ComponentProps<typeof ImportPgnSheet> = {
    ref: importSheet,
    incoming: flow.shared,
    onPresentedChange: presented => {
      importPresented.current = presented

      if (presented && closeImportRequested.current) {
        importSheet.current?.dismiss()
      }
    },
    onClose: closeImport,
    onImported: openBoard,
    onDismiss: () => {
      if (presentation.current !== 'manual' && presentation.current !== 'shared') {
        return
      }

      presentation.current = null
      closeImportRequested.current = false
      flow.dismissImport()
    },
  }

  const canReview = (boardId: string) =>
    ready &&
    AppState.currentState === 'active' &&
    reviewsReady &&
    reviewGames.some(game => game.id === boardId)

  const reviewSheetProps: ComponentProps<typeof ReviewGamePickerModal> = {
    ref: reviewSheet,
    games: reviewGames,
    loading: !reviewsReady,
    retry: retryReviews,
    onSelect: boardId => {
      if (
        flow.mode !== 'review' ||
        !reviewPresented.current ||
        closeReviewRequested.current ||
        !canReview(boardId)
      ) {
        return
      }

      selectedReview.current = boardId
      closeReviewRequested.current = true
      reviewSheet.current?.dismiss()
    },
    onPresentedChange: presented => {
      reviewPresented.current = presented

      if (presented && closeReviewRequested.current) {
        reviewSheet.current?.dismiss()
      }
    },
    onDismiss: () => {
      if (presentation.current !== 'review') {
        return
      }

      const boardId = selectedReview.current

      selectedReview.current = null
      reviewPresented.current = false
      closeReviewRequested.current = false
      presentation.current = null
      flow.dismissReview()

      if (boardId && canReview(boardId)) {
        openReview(boardId)
      }
    },
  }

  return { openAdd: flow.openAdd, addSheetProps, importSheetProps, reviewSheetProps }
}

export default useAddBoardFlow
