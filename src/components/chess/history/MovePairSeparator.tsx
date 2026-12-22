import { StyleSheet, View } from 'react-native'

import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import { getMoveSide } from '@/utils/chess/history/ply'

const MovePairSeparator = ({ leadingItem }: { leadingItem: { ply: number } }) => {
  const { colors } = useAppTheme()

  if (getMoveSide(leadingItem.ply) !== 'black') {
    return null
  }

  return (
    <View
      style={{
        alignSelf: 'center',
        height: 20,
        width: StyleSheet.hairlineWidth,
        marginHorizontal: Dimens.margin.small / 2,
        backgroundColor: colors.outlineVariant,
      }}
    />
  )
}

export default MovePairSeparator
