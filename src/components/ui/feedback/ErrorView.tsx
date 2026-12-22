import { View } from 'react-native'
import { Text } from 'react-native-paper'

import Button, { type ButtonProps } from '@/components/ui/actions/Button'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

import StateIllustration from './StateIllustration'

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
}: Props) => {
  const { colors } = useAppTheme()

  return (
    <View
      style={{
        width: '100%',
        maxWidth: Dimens.feedbackWidth,
        alignSelf: 'center',
        padding: Dimens.padding.large,
        alignItems: 'center',
        gap: Dimens.margin.large,
      }}
    >
      <StateIllustration kind='question' />

      <View style={{ gap: Dimens.margin.small, alignSelf: 'stretch' }}>
        <Text
          variant='titleLarge'
          testID={titleTestID}
          style={{ color: colors.onSurface, textAlign: 'center' }}
        >
          {title}
        </Text>

        {description ? (
          <Text
            variant='bodyMedium'
            style={{ color: colors.onSurfaceVariant, textAlign: 'center' }}
          >
            {description}
          </Text>
        ) : null}
      </View>

      {onRetry ? (
        <Button mode='contained' {...retryButtonProps} onPress={onRetry}>
          {retryLabel}
        </Button>
      ) : null}
    </View>
  )
}

export default ErrorView
