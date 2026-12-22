import { TextField } from '@/components/ui'

type Props = {
  mode: 'edit' | 'import'
  name: string
  whitePlayer: string
  blackPlayer: string
  onNameChange: (name: string) => void
  onWhitePlayerChange: (name: string) => void
  onBlackPlayerChange: (name: string) => void
  disabled: boolean
}

const BoardDetailsFields = ({
  mode,
  name,
  whitePlayer,
  blackPlayer,
  onNameChange,
  onWhitePlayerChange,
  onBlackPlayerChange,
  disabled,
}: Props) => {
  const importing = mode === 'import'
  const inputProps = importing ? { inSheet: true, editable: !disabled } : { disabled }

  return (
    <>
      <TextField
        {...inputProps}
        label={importing ? 'Board name (optional)' : 'Board name'}
        testID={importing ? 'import-pgn-name' : 'board-name'}
        value={name}
        onChangeText={onNameChange}
        autoCorrect={importing ? false : undefined}
        autoFocus={!importing}
        selectTextOnFocus={!importing}
      />

      <TextField
        {...inputProps}
        label='White player (optional)'
        value={whitePlayer}
        onChangeText={onWhitePlayerChange}
        autoCorrect={false}
      />

      <TextField
        {...inputProps}
        label='Black player (optional)'
        value={blackPlayer}
        onChangeText={onBlackPlayerChange}
        autoCorrect={false}
      />
    </>
  )
}

export default BoardDetailsFields
