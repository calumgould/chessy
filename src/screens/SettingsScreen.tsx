import { ScrollView } from 'react-native-gesture-handler'
import { Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import ActionListItem from '@/components/common/ActionListItem'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import RaisedPanel from '@/components/common/RaisedPanel'
import analysisProfiles from '@/constants/settings'
import stockfish from '@/constants/stockfish'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useSettings from '@/hooks/data/useSettings'
import Dimens from '@/theme/dimens'
import type { AnalysisProfile } from '@/types/settings'
import formatLabel from '@/utils/formatLabel'

const SettingsScreen = () => {
  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()
  const settings = useSettings()

  const changeProfile = (profile: AnalysisProfile) => {
    databaseMutation.run(() => commands.setAnalysisProfile(profile))
  }

  const changeArrow = (value: boolean) => {
    databaseMutation.run(() => commands.setShowSuggestionArrow(value))
  }

  if (settings.status === 'error') {
    return <ErrorView onRetry={settings.retry} />
  }

  if (settings.status !== 'ready') {
    return <LoadingView />
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1 }}>
      <ScrollView
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={{
          padding: Dimens.padding.medium,
          gap: Dimens.margin.medium,
          width: '100%',
          maxWidth: Dimens.contentWidth,
          alignSelf: 'center',
        }}
      >
        <RaisedPanel style={{ gap: Dimens.margin.small }}>
          <Text variant='titleLarge'>Analysis</Text>

          <Text variant='bodyMedium'>Deeper searches use more time and battery.</Text>

          {(['quick', 'standard', 'deep'] satisfies AnalysisProfile[]).map(profile => (
            <ActionListItem
              key={profile}
              testID={`analysis-profile-${profile}`}
              label={formatLabel(profile)}
              subtitle={`${analysisProfiles[profile].nodes.toLocaleString()} nodes`}
              onPress={() => changeProfile(profile)}
              showDivider
              rightItem={{
                type: 'radio',
                value: profile,
                status: settings.data.analysisProfile === profile ? 'checked' : 'unchecked',
                onPress: () => changeProfile(profile),
              }}
            />
          ))}

          <ActionListItem
            label='Suggestion arrow'
            onPress={() => changeArrow(!settings.data.showSuggestionArrow)}
            rightItem={{
              type: 'switch',
              testID: 'suggestion-arrow-toggle',
              value: settings.data.showSuggestionArrow,
              onValueChange: changeArrow,
            }}
          />
        </RaisedPanel>

        <RaisedPanel style={{ gap: Dimens.margin.small }}>
          <Text variant='titleLarge'>Sounds &amp; haptics</Text>

          <ActionListItem
            label='Move sounds'
            onPress={() => {
              databaseMutation.run(() =>
                commands.setMoveFeedback('moveSounds', !settings.data.moveSounds)
              )
            }}
            rightItem={{
              type: 'switch',
              testID: 'move-sounds-toggle',
              value: settings.data.moveSounds,
              onValueChange: value => {
                databaseMutation.run(() => commands.setMoveFeedback('moveSounds', value))
              },
            }}
          />

          <ActionListItem
            label='Move haptics'
            onPress={() => {
              databaseMutation.run(() =>
                commands.setMoveFeedback('moveHaptics', !settings.data.moveHaptics)
              )
            }}
            rightItem={{
              type: 'switch',
              testID: 'move-haptics-toggle',
              value: settings.data.moveHaptics,
              onValueChange: value => {
                databaseMutation.run(() => commands.setMoveFeedback('moveHaptics', value))
              },
            }}
          />
        </RaisedPanel>

        <RaisedPanel style={{ gap: Dimens.margin.small }}>
          <Text variant='titleLarge'>Engine</Text>

          <Text variant='bodyLarge'>{stockfish.displayName}</Text>
        </RaisedPanel>

        <Text variant='bodySmall' style={{ textAlign: 'center' }}>
          Built by Calum Gould
        </Text>
      </ScrollView>
    </SafeAreaView>
  )
}

export default SettingsScreen
