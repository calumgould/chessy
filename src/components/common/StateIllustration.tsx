import { View } from 'react-native'
import { SvgXml } from 'react-native-svg'

import board from '../../../assets/illustrations/board.svg'
import history from '../../../assets/illustrations/history.svg'
import question from '../../../assets/illustrations/question.svg'
import review from '../../../assets/illustrations/review.svg'

export type StateIllustrationKind = 'question' | 'board' | 'review' | 'history'

type Props = {
  kind: StateIllustrationKind
  compact?: boolean
}

const illustrations: Record<StateIllustrationKind, string> = { question, board, review, history }

const StateIllustration = ({ kind, compact = false }: Props) => (
  <View style={{ width: compact ? 112 : 176, maxWidth: '100%', aspectRatio: 200 / 168 }}>
    <SvgXml xml={illustrations[kind]} width='100%' height='100%' />
  </View>
)

export default StateIllustration
