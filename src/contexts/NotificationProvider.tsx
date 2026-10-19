import { createContext, type ReactNode, useCallback, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import { Banner, Portal } from 'react-native-paper'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'

export const NotificationContext = createContext<((message: string) => void) | null>(null)

const NotificationProvider = ({ children }: { children: ReactNode }) => {
  const [notification, setNotification] = useState<{ message: string } | null>(null)
  const notify = useCallback((message: string) => setNotification({ message }), [])
  const insets = useSafeAreaInsets()
  const { colors } = useAppTheme()

  return (
    <NotificationContext.Provider value={notify}>
      <Portal.Host>{children}</Portal.Host>

      {notification ? (
        <View
          pointerEvents='box-none'
          style={[
            StyleSheet.absoluteFill,
            {
              top: insets.top + Dimens.margin.small,
              left: insets.left + Dimens.margin.small,
              right: insets.right + Dimens.margin.small,
            },
          ]}
        >
          <Banner
            visible
            accessibilityRole='alert'
            style={{
              backgroundColor: colors.surface,
              borderLeftWidth: 4,
              borderLeftColor: colors.error,
            }}
            actions={[{ label: 'Dismiss', onPress: () => setNotification(null) }]}
          >
            {notification.message}
          </Banner>
        </View>
      ) : null}
    </NotificationContext.Provider>
  )
}

export default NotificationProvider
