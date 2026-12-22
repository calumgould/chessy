import type { ComponentProps } from 'react'
import { Text as PaperText } from 'react-native-paper'

import useAppTheme from '@/hooks/theme/useAppTheme'

type Props = Omit<ComponentProps<typeof PaperText>, 'theme'> & {
  tone?: 'muted' | 'error'
  semibold?: boolean
}

const Text = ({ tone, semibold, style, ...props }: Props) => {
  const { colors } = useAppTheme()

  return (
    <PaperText
      {...props}
      style={[
        tone === 'muted' && { color: colors.onSurfaceVariant },
        tone === 'error' && { color: colors.error },
        semibold && { fontWeight: '600' },
        style,
      ]}
    />
  )
}

export default Text
