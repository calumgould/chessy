import { Text } from '@/components/ui'

const EvaluationHeading = ({ title }: { title: string }) => (
  <Text variant='titleMedium' tone='muted' style={{ flexShrink: 1 }}>
    {title}
  </Text>
)

export default EvaluationHeading
