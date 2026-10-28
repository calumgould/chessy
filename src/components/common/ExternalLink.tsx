import { useState } from 'react'
import { Linking, View } from 'react-native'
import { Text } from 'react-native-paper'

import Button from '@/components/common/Button'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

type ExternalLinkProps = {
  label: string
  url: string
}

const ExternalLink = ({ label, url }: ExternalLinkProps) => {
  const { colors } = useAppTheme()

  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  const openLink = async () => {
    setFailedUrl(null)

    try {
      await Linking.openURL(url)
    } catch {
      setFailedUrl(url)
    }
  }

  return (
    <View style={{ gap: Dimens.margin.small }}>
      <Button icon='open-in-new' onPress={openLink} style={{ alignSelf: 'flex-start' }}>
        {label}
      </Button>

      {failedUrl === url ? (
        <View style={{ gap: Dimens.margin.small }}>
          <Text variant='bodySmall' style={{ color: colors.error }}>
            Could not open this link. Try again or copy the address into your browser.
          </Text>

          <Text selectable variant='bodySmall'>
            {url}
          </Text>
        </View>
      ) : null}
    </View>
  )
}

export default ExternalLink
