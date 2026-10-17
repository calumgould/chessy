import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import { NavigationContainer } from '@react-navigation/native'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import { useEffect } from 'react'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { Button, PaperProvider, Text } from 'react-native-paper'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'

import { DatabaseProvider } from '@/contexts/DatabaseContext'
import { useDatabaseStartup } from '@/hooks/data/useDatabaseStartup'
import { RootStack } from '@/navigation/RootStack'
import { Dimens } from '@/theme/dimens'
import { navigationDarkTheme, paperDarkTheme } from '@/theme/theme'

void (async () => {
  try {
    await SplashScreen.preventAutoHideAsync()
  } catch (error) {
    console.warn('Could not keep the splash screen visible', error)
  }
})()

const App = () => {
  const startup = useDatabaseStartup()

  useEffect(() => {
    if (startup.status !== 'loading') {
      SplashScreen.hide()
    }
  }, [startup.status])

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: paperDarkTheme.colors.background }}>
      <SafeAreaProvider>
        <PaperProvider theme={paperDarkTheme}>
          <NavigationContainer theme={navigationDarkTheme}>
            {startup.status === 'ready' ? (
              <DatabaseProvider connection={startup.data}>
                <BottomSheetModalProvider>
                  <RootStack />
                </BottomSheetModalProvider>
              </DatabaseProvider>
            ) : null}

            {startup.status === 'error' ? (
              <SafeAreaView
                style={{
                  flex: 1,
                  justifyContent: 'center',
                  padding: Dimens.spacing.large,
                  gap: Dimens.spacing.large,
                }}
              >
                <Text testID='boards-load-error'>Could not read saved data. Please try again.</Text>

                <Button testID='boards-load-retry' mode='contained' onPress={startup.retry}>
                  Retry loading
                </Button>
              </SafeAreaView>
            ) : null}

            <StatusBar style='light' />
          </NavigationContainer>
        </PaperProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}

export default App
