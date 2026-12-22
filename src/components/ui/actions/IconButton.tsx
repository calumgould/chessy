import type { ComponentProps } from 'react'
import { IconButton as PaperIconButton } from 'react-native-paper'

import useAppTheme from '@/hooks/theme/useAppTheme'
import { useCommonStyles } from '@/theme/styles'

export type IconButtonProps = Omit<ComponentProps<typeof PaperIconButton>, 'theme'> & {
  variant?: 'raised' | 'compact'
}

const IconButton = ({ variant, disabled, style, ...props }: IconButtonProps) => {
  const appTheme = useAppTheme()
  const commonStyles = useCommonStyles()

  const raised = variant === 'raised'

  return (
    <PaperIconButton
      mode={raised ? 'contained' : undefined}
      containerColor={raised ? appTheme.colors.primary : undefined}
      iconColor={raised ? appTheme.colors.onPrimary : undefined}
      {...props}
      disabled={disabled}
      style={[
        variant === 'compact' && commonStyles.compactIconButton,
        raised && commonStyles.raisedButton,
        raised && disabled && commonStyles.raisedButtonDisabled,
        style,
      ]}
    />
  )
}

export default IconButton
