import { type BottomSheetModal, BottomSheetTextInput } from '@gorhom/bottom-sheet'
import { forwardRef, useRef } from 'react'
import { Keyboard, View } from 'react-native'
import { Text, TextInput } from 'react-native-paper'

import BottomSheetScrollModal from '@/components/common/bottom-sheet/BottomSheetScrollModal'
import Button from '@/components/common/Button'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useSettings from '@/hooks/data/useSettings'
import useImportDraft from '@/hooks/sharing/useImportDraft'
import useAppTheme from '@/hooks/theme/useAppTheme'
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

  const draft = useImportDraft(incoming)

  const {
    pgn,
    name,
    whitePlayer,
    blackPlayer,
    canImport,
    validationError,
    setPgn,
    setName,
    setWhitePlayer,
    setBlackPlayer,
  } = draft

  const submitting = useRef(false)
  const committed = useRef(false)

  const importGame = () => {
    if (submitting.current || settings.status !== 'ready' || !canImport) {
      return
    }

    submitting.current = true

    const result = databaseMutation.run(() =>
      commands.importPgn(pgn, name.trim() ? name : undefined, { whitePlayer, blackPlayer })
    )

    if (result.ok) {
      committed.current = true
      Keyboard.dismiss()
      onClose()
    } else {
      submitting.current = false
    }
  }

  return (
    <BottomSheetScrollModal
      ref={ref}
      baseProps={{
        enableBlurKeyboardOnGesture: true,
        onPresentedChange,
        onDismiss: () => {
          submitting.current = false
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
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <Text variant='titleLarge' style={{ flex: 1 }}>
          Import PGN
        </Text>

        <Button
          testID='import-pgn-close'
          onPress={() => {
            Keyboard.dismiss()
            onClose()
          }}
        >
          Close
        </Button>
      </View>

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

          <TextInput
            testID='import-pgn-name'
            label='Board name (optional)'
            value={name}
            onChangeText={setName}
            mode='outlined'
            autoCorrect={false}
            render={props => <BottomSheetTextInput {...props} />}
          />

          <TextInput
            label='White player (optional)'
            value={whitePlayer}
            onChangeText={setWhitePlayer}
            mode='outlined'
            autoCorrect={false}
            render={props => <BottomSheetTextInput {...props} />}
          />

          <TextInput
            label='Black player (optional)'
            value={blackPlayer}
            onChangeText={setBlackPlayer}
            mode='outlined'
            autoCorrect={false}
            render={props => <BottomSheetTextInput {...props} />}
          />

          <TextInput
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
            disabled={!canImport}
          >
            Import game
          </Button>
        </>
      )}
    </BottomSheetScrollModal>
  )
})

ImportPgnSheet.displayName = 'ImportPgnSheet'

export default ImportPgnSheet
