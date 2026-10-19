import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { type ComponentProps, useEffect, useRef, useState } from 'react'
import { AppState } from 'react-native'

import type AddSheet from '@/components/modals/AddSheet'
import type ImportPgnSheet from '@/components/modals/ImportPgnSheet'
import useImportFlow from '@/hooks/sharing/useImportFlow'
import type { SharedPgnDraft } from '@/types/sharing'

const useAddBoardFlow = ({
  ready,
  incoming,
  onShareDismissed,
  openBoard,
}: {
  ready: boolean
  incoming: SharedPgnDraft | null
  onShareDismissed: (id: string) => void
  openBoard: () => void
}) => {
  const sheet = useRef<BottomSheetModal>(null)
  const importSheet = useRef<BottomSheetModal>(null)
  const addPresented = useRef(false)
  const importPresented = useRef(false)
  const closeAddRequested = useRef(false)
  const closeImportRequested = useRef(false)
  const presentation = useRef<'add' | 'manual' | 'shared' | null>(null)

  const [foreground, setForeground] = useState(AppState.currentState === 'active')

  const flow = useImportFlow(incoming, ready && foreground, onShareDismissed)

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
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
    onPresentedChange: presented => {
      addPresented.current = presented

      if (presented && closeAddRequested.current) {
        sheet.current?.dismiss()
      }
    },
    onSelected: destination => {
      if (!flow.selectAdd(destination)) {
        return
      }

      closeAddRequested.current = true

      if (addPresented.current) {
        sheet.current?.dismiss()
      }
    },
    onDismiss: () => {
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
      presentation.current = null
      closeImportRequested.current = false
      flow.dismissImport()
    },
  }

  return { openAdd: flow.openAdd, addSheetProps, importSheetProps }
}

export default useAddBoardFlow
