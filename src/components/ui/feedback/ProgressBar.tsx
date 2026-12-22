import { ProgressBar as PaperProgressBar } from 'react-native-paper'

type Props = {
  ratio?: number
  testID?: string
}

const ProgressBar = ({ ratio, testID }: Props) => (
  <PaperProgressBar
    testID={testID}
    {...(ratio === undefined
      ? { indeterminate: true }
      : { progress: Math.max(0, Math.min(1, ratio)) })}
  />
)

export default ProgressBar
