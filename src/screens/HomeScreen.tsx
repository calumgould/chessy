import { ScrollView, StyleSheet, View } from 'react-native'
import { Surface, Text, useTheme } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import { layout, spacing } from '@/theme/theme'

export const HomeScreen = () => {
  const { colors } = useTheme()

  return (
    <SafeAreaView style={[styles.screen, { backgroundColor: colors.background }]}>
      <ScrollView contentContainerStyle={styles.scrollContent}>
        <View style={styles.content}>
          <Text variant='labelLarge' style={{ color: colors.primary }}>
            A quiet space for chess
          </Text>
          <Text accessibilityRole='header' variant='displayMedium' style={styles.title}>
            Chessy
          </Text>
          <Text variant='bodyLarge' style={{ color: colors.onSurfaceVariant }}>
            A personal place to explore positions and understand the moves behind them.
          </Text>
          <Surface elevation={1} style={styles.note}>
            <Text accessibilityRole='header' variant='titleMedium'>
              The foundation is ready
            </Text>
            <Text variant='bodyLarge' style={{ color: colors.onSurfaceVariant }}>
              Boards and analysis are not implemented yet. The plan is offline analysis, clear
              explanations, and multiple saved boards on this device.
            </Text>
          </Surface>
          <Text variant='bodyMedium' style={[styles.footer, { color: colors.onSurfaceVariant }]}>
            No account. No cloud service.
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  screen: { flex: 1 },
  scrollContent: { flexGrow: 1, justifyContent: 'center', padding: spacing.large },
  content: { width: '100%', maxWidth: layout.contentWidth, alignSelf: 'center' },
  title: { marginTop: spacing.small, marginBottom: spacing.medium },
  note: {
    marginTop: spacing.extraLarge,
    padding: spacing.large,
    gap: spacing.medium,
    borderRadius: layout.cornerRadius,
  },
  footer: { marginTop: spacing.large },
})
