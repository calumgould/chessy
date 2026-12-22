import type { ComponentProps } from 'react'
import { Button as PaperButton } from 'react-native-paper'

import useAppTheme from '@/hooks/theme/useAppTheme'
import { useCommonStyles } from '@/theme/styles'

export type ButtonProps = Omit<ComponentProps<typeof PaperButton>, 'theme'> & {
  variant?: 'raised'
}

const Button = ({ variant, disabled, style, ...props }: ButtonProps) => {
  const appTheme = useAppTheme()
  const commonStyles = useCommonStyles()

  const raised = variant === 'raised'

  return (
    <PaperButton
      mode={raised ? 'contained' : undefined}
      buttonColor={raised ? appTheme.colors.primary : undefined}
      textColor={raised ? appTheme.colors.onPrimary : undefined}
      {...props}
      disabled={disabled}
      style={[
        raised && commonStyles.raisedButton,
        raised && disabled && commonStyles.raisedButtonDisabled,
        style,
      ]}
    />
  )
}

export default Button
