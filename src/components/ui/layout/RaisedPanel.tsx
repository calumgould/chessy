import type { ComponentProps } from 'react'
import { Surface } from 'react-native-paper'

import Dimens from '@/theme/dimens'
import { useCommonStyles } from '@/theme/styles'

export type RaisedPanelProps = Omit<ComponentProps<typeof Surface>, 'theme'> & {
  compact?: boolean
}

const RaisedPanel = ({ compact = false, style, ...props }: RaisedPanelProps) => {
  const commonStyles = useCommonStyles()

  return (
    <Surface
      elevation={2}
      mode='flat'
      {...props}
      style={[
        commonStyles.raisedPanel,
        {
          padding: compact ? Dimens.padding.small : Dimens.padding.medium,
          gap: compact ? Dimens.margin.small : Dimens.margin.medium,
        },
        style,
      ]}
    />
  )
}

export default RaisedPanel
