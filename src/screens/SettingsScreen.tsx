import { ScrollView } from 'react-native-gesture-handler'
import { Surface, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import { ActionListItem } from '@/components/common/ActionListItem'
import { DatabaseReadStatus } from '@/components/common/DatabaseReadStatus'
import { analysisProfiles } from '@/constants/settings'
import { useBoardCommands } from '@/hooks/data/useBoardCommands'
import { useDatabaseMutation } from '@/hooks/data/useDatabaseMutation'
import { useSettings } from '@/hooks/data/useSettings'
import { useAppTheme } from '@/hooks/theme/useAppTheme'
import { Dimens } from '@/theme/dimens'
import type { AnalysisProfile } from '@/types/settings'

export const SettingsScreen = () => {
  const commands = useBoardCommands()
  const mutation = useDatabaseMutation()
  const settings = useSettings()

  const { colors } = useAppTheme()

  const changeProfile = (profile: AnalysisProfile) => {
    mutation.run(() => commands.setAnalysisProfile(profile))
  }

  const changeArrow = (value: boolean) => {
    mutation.run(() => commands.setShowSuggestionArrow(value))
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1 }}>
      <ScrollView
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={{
          padding: Dimens.spacing.medium,
          gap: Dimens.spacing.medium,
          width: '100%',
          maxWidth: Dimens.layout.contentWidth,
          alignSelf: 'center',
        }}
      >
        {settings.status !== 'ready' ? (
          <DatabaseReadStatus status={settings.status} retry={settings.retry} subject='settings' />
        ) : (
          <Surface
            elevation={1}
            style={{
              padding: Dimens.spacing.medium,
              borderRadius: Dimens.layout.cornerRadius,
              gap: Dimens.spacing.small,
            }}
          >
            <Text variant='titleLarge'>Analysis</Text>

            <Text variant='bodyMedium'>Deeper searches use more time and battery.</Text>

            {(['quick', 'standard', 'deep'] satisfies AnalysisProfile[]).map(profile => (
              <ActionListItem
                key={profile}
                testID={`analysis-profile-${profile}`}
                label={analysisProfiles[profile].label}
                subtitle={`${analysisProfiles[profile].nodes.toLocaleString()} nodes`}
                showDivider
                rightItem={{
                  type: 'radio',
                  value: profile,
                  selected: settings.data.analysisProfile === profile,
                  onPress: () => changeProfile(profile),
                }}
              />
            ))}

            <ActionListItem
              label='Suggestion arrow'
              rightItem={{
                type: 'switch',
                testID: 'suggestion-arrow-toggle',
                value: settings.data.showSuggestionArrow,
                onValueChange: changeArrow,
              }}
            />
          </Surface>
        )}

        <Surface
          elevation={1}
          style={{
            padding: Dimens.spacing.medium,
            borderRadius: Dimens.layout.cornerRadius,
            gap: Dimens.spacing.small,
          }}
        >
          <Text variant='titleLarge'>Engine</Text>

          <Text variant='bodyLarge'>Stockfish 19</Text>

          <Text variant='bodyMedium'>Single thread · Full NNUE · 64 MiB hash</Text>
        </Surface>

        {mutation.error && (
          <Text
            accessibilityRole='alert'
            testID='settings-save-status'
            variant='bodySmall'
            style={{ color: colors.error }}
          >
            {mutation.error} Choose the setting again to retry.
          </Text>
        )}
      </ScrollView>
    </SafeAreaView>
  )
}
