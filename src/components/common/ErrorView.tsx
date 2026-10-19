import { View } from 'react-native'
import { Text } from 'react-native-paper'

import Button, { type ButtonProps } from '@/components/common/Button'
import Dimens from '@/theme/dimens'

type Props = {
  title?: string
  description?: string
  onRetry?: () => void
  retryLabel?: string
  retryButtonProps?: Pick<ButtonProps, 'mode' | 'disabled' | 'testID'>
  titleTestID?: string
}

const ErrorView = ({
  title = 'Could not load data.',
  description,
  onRetry,
  retryLabel = 'Retry',
  retryButtonProps,
  titleTestID,
}: Props) => (
  <View
    style={{
      padding: Dimens.padding.large,
      alignItems: 'center',
      gap: Dimens.margin.medium,
    }}
  >
    <Text testID={titleTestID}>{title}</Text>

    {description ? <Text>{description}</Text> : null}

    {onRetry ? (
      <Button {...retryButtonProps} onPress={onRetry}>
        {retryLabel}
      </Button>
    ) : null}
  </View>
)

export default ErrorView
