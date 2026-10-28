import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import type { PropsWithChildren } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'

import NotificationProvider from '@/contexts/NotificationProvider'

const ModalProviders = ({ children }: PropsWithChildren) => (
  <GestureHandlerRootView style={{ flex: 1 }}>
    <NotificationProvider>
      <BottomSheetModalProvider>{children}</BottomSheetModalProvider>
    </NotificationProvider>
  </GestureHandlerRootView>
)

export default ModalProviders
