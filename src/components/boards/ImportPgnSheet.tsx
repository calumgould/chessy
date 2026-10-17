import { type BottomSheetModal, BottomSheetTextInput } from '@gorhom/bottom-sheet'
import { forwardRef, useRef, useState } from 'react'
import { Keyboard, View } from 'react-native'
import { Button, Text, TextInput } from 'react-native-paper'

import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { SheetModal } from '@/components/common/SheetModal'
import { useBoardCommands } from '@/hooks/data/useBoardCommands'
import { useDatabaseMutation } from '@/hooks/data/useDatabaseMutation'
import { useSettings } from '@/hooks/data/useSettings'
import { useAppTheme } from '@/hooks/theme/useAppTheme'

export const ImportPgnSheet = forwardRef<
  BottomSheetModal,
  { onClose: () => void; onImported: () => void }
>(({ onClose, onImported }, ref) => {
  const { colors } = useAppTheme()
  const commands = useBoardCommands()
  const mutation = useDatabaseMutation()
  const settings = useSettings()
  const [pgn, setPgn] = useState('')
  const [name, setName] = useState('')
  const submitting = useRef(false)
  const committed = useRef(false)

  const importGame = () => {
    if (submitting.current || settings.status !== 'ready') {
      return
    }

    submitting.current = true

    const result = mutation.run(() => commands.importPgn(pgn, name.trim() ? name : undefined))

    if (result.ok) {
      committed.current = true
      Keyboard.dismiss()
      onClose()
    } else {
      submitting.current = false
    }
  }

  return (
    <SheetModal
      ref={ref}
      scroll
      keyboard
      onDismiss={() => {
        submitting.current = false

        if (committed.current) {
          committed.current = false
          setPgn('')
          setName('')
          mutation.clearError()
          onImported()
        }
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

      {settings.status !== 'ready' ? (
        <DatabaseReadStatus status={settings.status} retry={settings.retry} subject='settings' />
      ) : null}

      {mutation.error ? <Text style={{ color: colors.error }}>{mutation.error}</Text> : null}

      <Button
        testID='import-pgn-submit'
        mode='contained'
        onPress={importGame}
        disabled={settings.status !== 'ready'}
      >
        Import game
      </Button>
    </SheetModal>
  )
})

ImportPgnSheet.displayName = 'ImportPgnSheet'
