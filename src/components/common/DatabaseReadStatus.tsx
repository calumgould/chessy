import { View } from 'react-native'
import { Button, Text } from 'react-native-paper'

import { LoadingView } from '@/components/common/LoadingView'
import { Dimens } from '@/theme/dimens'

export const DatabaseReadStatus = ({
  status,
  retry,
  subject,
}: {
  status: 'loading' | 'error'
  retry: () => void
  subject: string
}) => (
  <View style={{ padding: Dimens.spacing.medium, gap: Dimens.spacing.medium }}>
    {status === 'loading' ? (
      <LoadingView label={`Loading ${subject}`} />
    ) : (
      <>
        <Text accessibilityRole='alert'>Could not load {subject}.</Text>

        <Button onPress={retry}>Retry</Button>
      </>
    )}
  </View>
)
