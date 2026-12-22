import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { forwardRef, useRef, useState } from 'react'
import { Keyboard, View } from 'react-native'

import BoardDetailsFields from '@/components/boards/BoardDetailsFields'
import {
  ActivityIndicator,
  BottomSheetScrollModal,
  Button,
  ErrorView,
  LoadingView,
  Text,
  TextField,
} from '@/components/ui'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useSettings from '@/hooks/data/useSettings'
import useImportDraft from '@/hooks/sharing/useImportDraft'
import useImportSubmission from '@/hooks/sharing/useImportSubmission'
import Dimens from '@/theme/dimens'

const ImportPgnSheet = forwardRef<
  BottomSheetModal,
  {
    onClose: () => void
    onImported: () => void
    onDismiss: () => void
    onPresentedChange: (presented: boolean) => void
  }
>(({ onClose, onImported, onDismiss, onPresentedChange }, ref) => {
  const settings = useSettings()

  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()

  const [presented, setPresented] = useState(false)

  const committed = useRef(false)

  const draft = useImportDraft(presented)

  const {
    pgn,
    name,
    whitePlayer,
    blackPlayer,
    canImport,
    validationError,
    validationPending,
    setPgn,
    setName,
    setWhitePlayer,
    setBlackPlayer,
  } = draft

  const submission = useImportSubmission({
    owner: pgn,
    ready: presented && settings.status === 'ready' && canImport && !committed.current,
    commit: (snapshot) =>
      databaseMutation.run(() =>
        commands.importPgn(snapshot.pgn, snapshot.name.trim() ? snapshot.name : undefined, {
          whitePlayer: snapshot.whitePlayer,
          blackPlayer: snapshot.blackPlayer,
        })
      ).ok,
    onCommitted: () => {
      committed.current = true
      Keyboard.dismiss()
      onClose()
    },
  })

  const close = () => {
    submission.cancel()
    draft.cancelValidation()
    setPresented(false)
    onClose()
  }

  const importGame = () => submission.submit({ pgn, name, whitePlayer, blackPlayer })

  return (
    <BottomSheetScrollModal
      ref={ref}
      baseProps={{
        title: 'Import PGN',
        enableBlurKeyboardOnGesture: true,
        onClose: close,
        onAnimate: (_fromIndex, toIndex) => {
          if (toIndex === -1) {
            submission.cancel()
          }
        },
        onPresentedChange: (value) => {
          if (!value) {
            submission.cancel()
          }

          setPresented(value)
          onPresentedChange(value)
        },
        onDismiss: () => {
          submission.cancel()
          draft.dismiss(committed.current)
          databaseMutation.clearError()

          if (committed.current) {
            committed.current = false
            onImported()
          }

          onDismiss()
        },
      }}
    >
      {settings.status === 'error' ? (
        <ErrorView onRetry={settings.retry} />
      ) : settings.status !== 'ready' ? (
        <LoadingView />
      ) : (
        <>
          {validationError ? <Text tone='error'>{validationError}</Text> : null}

          {validationPending ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Dimens.margin.small }}>
              <ActivityIndicator size='small' />

              <Text>Checking PGN…</Text>
            </View>
          ) : null}

          <BoardDetailsFields
            mode='import'
            disabled={submission.busy}
            name={name}
            whitePlayer={whitePlayer}
            blackPlayer={blackPlayer}
            onNameChange={setName}
            onWhitePlayerChange={setWhitePlayer}
            onBlackPlayerChange={setBlackPlayer}
          />

          <TextField
            inSheet
            editable={!submission.busy}
            testID='import-pgn-input'
            label='PGN'
            value={pgn}
            onChangeText={setPgn}
            multiline
            autoCorrect={false}
            autoCapitalize='none'
            submitBehavior='newline'
            style={{ height: 180 }}
            contentStyle={{ textAlignVertical: 'top' }}
          />

          <Button
            testID='import-pgn-submit'
            mode='contained'
            onPress={importGame}
            disabled={!canImport || submission.busy}
            loading={submission.busy}
          >
            {submission.busy ? 'Importing game…' : 'Import game'}
          </Button>
        </>
      )}
    </BottomSheetScrollModal>
  )
})

ImportPgnSheet.displayName = 'ImportPgnSheet'

export default ImportPgnSheet
