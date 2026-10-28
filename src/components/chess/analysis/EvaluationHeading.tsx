import { Text } from 'react-native-paper'

import useAppTheme from '@/hooks/theme/useAppTheme'

const EvaluationHeading = ({ title }: { title: string }) => {
  const { colors } = useAppTheme()

  return (
    <Text variant='titleMedium' style={{ color: colors.onSurfaceVariant, flexShrink: 1 }}>
      {title}
    </Text>
  )
}

export default EvaluationHeading
