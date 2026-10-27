import MaterialCommunityIcons from '@expo/vector-icons/MaterialCommunityIcons'
import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import { NavigationContainer } from '@react-navigation/native'
import { useFonts } from 'expo-font'
import { useLinkingURL } from 'expo-linking'
import { ShareIntentProvider, useShareIntentContext } from 'expo-share-intent'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect, useState } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { KeyboardProvider } from 'react-native-keyboard-controller'
import { PaperProvider } from 'react-native-paper'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

import ErrorView from '@/components/common/ErrorView'
import DatabaseProvider from '@/contexts/DatabaseProvider'
import NotificationProvider from '@/contexts/NotificationProvider'
import useDatabaseStartup from '@/hooks/data/useDatabaseStartup'
import useIncomingShares from '@/hooks/sharing/useIncomingShares'
import RootStack from '@/navigation/RootStack'
import readSharedPgnFile, { deleteSharedPgnFile } from '@/services/readSharedPgnFile'
import { navigationDarkTheme, paperDarkTheme } from '@/theme/theme'

void (async () => {
  try {
    await SplashScreen.preventAutoHideAsync()
  } catch (error) {
    console.warn('Could not keep the splash screen visible', error)
  }
})()

const AppContent = () => {
  const shares = useIncomingShares(
    useShareIntentContext(),
    useLinkingURL(),
    readSharedPgnFile,
    deleteSharedPgnFile
  )

  const startup = useDatabaseStartup()

  const [fontsLoaded, fontError] = useFonts(MaterialCommunityIcons.font)

  const [navigationReady, setNavigationReady] = useState(false)

  useEffect(() => {
    if (startup.status !== 'loading' && (fontsLoaded || fontError)) {
      SplashScreen.hide()
    }
  }, [startup.status, fontsLoaded, fontError])

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: paperDarkTheme.colors.background }}>
      <SafeAreaProvider>
        <KeyboardProvider>
          <PaperProvider theme={paperDarkTheme}>
            <NotificationProvider>
              <NavigationContainer
                theme={navigationDarkTheme}
                onReady={() => setNavigationReady(true)}
              >
                {startup.status === 'ready' ? (
                  <DatabaseProvider connection={startup.data}>
                    <BottomSheetModalProvider>
                      <RootStack
                        ready={navigationReady}
                        incoming={shares.incoming}
                        onShareDismissed={shares.acknowledge}
                      />
                    </BottomSheetModalProvider>
                  </DatabaseProvider>
                ) : null}

                {startup.status === 'error' ? (
                  <SafeAreaView
                    style={{
                      flex: 1,
                      justifyContent: 'center',
                    }}
                  >
                    <ErrorView
                      title='Could not load saved data'
                      description='Please try loading again.'
                      titleTestID='boards-load-error'
                      onRetry={startup.retry}
                      retryLabel='Retry loading'
                      retryButtonProps={{ testID: 'boards-load-retry', mode: 'contained' }}
                    />
                  </SafeAreaView>
                ) : null}

                <StatusBar style='light' />
              </NavigationContainer>
            </NotificationProvider>
          </PaperProvider>
        </KeyboardProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

const App = () => (
  <ShareIntentProvider options={{ scheme: 'chessy', resetOnBackground: false }}>
    <AppContent />
  </ShareIntentProvider>
)

export default App
