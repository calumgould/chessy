import type { BottomSheetModal } from '@gorhom/bottom-sheet'
import { useIsFocused, useNavigation } from '@react-navigation/native'
import { useCallback, useEffect, useLayoutEffect, useRef } from 'react'

import IconButton from '@/components/common/IconButton'
import VectorIcon from '@/components/common/VectorIcon'
import useAppTheme from '@/hooks/theme/useAppTheme'
import type { ReviewDisplayProgress } from '@/types/games'
import type { GameReviewScreenProps } from '@/types/navigation'

const useGameReviewSummary = ({
  evidenceKey,
  progress,
  summaryOpen,
  pause,
}: {
  evidenceKey: string | null
  progress: ReviewDisplayProgress | null
  summaryOpen: boolean
  pause: () => void
}) => {
  const { colors } = useAppTheme()
  const focused = useIsFocused()

  const navigation = useNavigation<GameReviewScreenProps['navigation']>()

  const sheet = useRef<BottomSheetModal>(null)
  const presented = useRef<string | null>(null)

  const available = Boolean(evidenceKey) && !progress

  const open = useCallback(() => {
    pause()
    sheet.current?.present()
  }, [pause])

  const close = () => sheet.current?.dismiss()

  useLayoutEffect(() => {
    navigation.setOptions({
      headerRight: available
        ? () => (
            <IconButton
              testID='review-summary-open'
              icon={({ size, color }) => (
                <VectorIcon name='format-list-bulleted' size={size} color={color} />
              )}
              iconColor={colors.onSurface}
              style={{ width: 44, height: 44, margin: 0 }}
              onPress={open}
            />
          )
        : undefined,
    })

    return () => navigation.setOptions({ headerRight: undefined })
  }, [navigation, available, open, colors.onSurface])

  useEffect(() => {
    if (evidenceKey && !progress && focused && presented.current !== evidenceKey) {
      presented.current = evidenceKey
      open()
    }
  }, [evidenceKey, progress, focused, open])

  useEffect(() => {
    if (summaryOpen && (!focused || !evidenceKey || progress)) {
      sheet.current?.dismiss()
    }
  }, [focused, evidenceKey, progress, summaryOpen])

  return { sheet, close }
}

export default useGameReviewSummary
