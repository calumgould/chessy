import { type BottomSheetModal, BottomSheetTextInput } from '@gorhom/bottom-sheet'
import { forwardRef, useRef, useState } from 'react'
import { Keyboard, View } from 'react-native'
import { ActivityIndicator, Text, TextInput } from 'react-native-paper'

import BottomSheetScrollModal from '@/components/common/bottom-sheet/BottomSheetScrollModal'
import Button from '@/components/common/Button'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useSettings from '@/hooks/data/useSettings'
import useImportDraft from '@/hooks/sharing/useImportDraft'
import useImportSubmission from '@/hooks/sharing/useImportSubmission'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { SharedPgnDraft } from '@/types/sharing'

const ImportPgnSheet = forwardRef<
  BottomSheetModal,
  {
    incoming: SharedPgnDraft | null
    onClose: () => void
    onImported: () => void
    onDismiss: () => void
    onPresentedChange: (presented: boolean) => void
  }
>(({ incoming, onClose, onImported, onDismiss, onPresentedChange }, ref) => {
  const { colors } = useAppTheme()

  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()
  const settings = useSettings()

  const [presented, setPresented] = useState(false)

  const draft = useImportDraft(incoming, presented)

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

  const committed = useRef(false)

  const submission = useImportSubmission({
    owner: JSON.stringify([incoming?.id ?? null, pgn]),
    ready: presented && settings.status === 'ready' && canImport && !committed.current,
    commit: snapshot =>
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
        onPresentedChange: value => {
          if (!value) submission.cancel()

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
          {incoming?.error && pgn === incoming.pgn ? (
            <Text style={{ color: colors.error }}>{incoming.error}</Text>
          ) : validationError ? (
            <Text style={{ color: colors.error }}>{validationError}</Text>
          ) : null}

          {validationPending ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Dimens.margin.small }}>
              <ActivityIndicator size='small' />

              <Text>Checking PGN…</Text>
            </View>
          ) : null}

          <TextInput
            editable={!submission.busy}
            testID='import-pgn-name'
            label='Board name (optional)'
            value={name}
            onChangeText={setName}
            mode='outlined'
            autoCorrect={false}
            render={props => <BottomSheetTextInput {...props} />}
          />

          <TextInput
            editable={!submission.busy}
            label='White player (optional)'
            value={whitePlayer}
            onChangeText={setWhitePlayer}
            mode='outlined'
            autoCorrect={false}
            render={props => <BottomSheetTextInput {...props} />}
          />

          <TextInput
            editable={!submission.busy}
            label='Black player (optional)'
            value={blackPlayer}
            onChangeText={setBlackPlayer}
            mode='outlined'
            autoCorrect={false}
            render={props => <BottomSheetTextInput {...props} />}
          />

          <TextInput
            editable={!submission.busy}
            testID='import-pgn-input'
            label='PGN'
            value={pgn}
            onChangeText={setPgn}
            multiline
            mode='outlined'
            autoCorrect={false}
            autoCapitalize='none'
            submitBehavior='newline'
            style={{ height: 180 }}
            contentStyle={{ textAlignVertical: 'top' }}
            render={props => <BottomSheetTextInput {...props} />}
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
