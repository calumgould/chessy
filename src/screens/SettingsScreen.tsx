import Slider from '@react-native-community/slider'
import { useState } from 'react'
import { View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import ActionListItem from '@/components/common/ActionListItem'
import Button from '@/components/common/Button'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import RaisedPanel from '@/components/common/RaisedPanel'
import analysisProfiles from '@/constants/settings'
import stockfish from '@/constants/stockfish'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useSettings from '@/hooks/data/useSettings'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { AnalysisProfile } from '@/types/settings'
import formatLabel from '@/utils/formatLabel'

const SettingsScreen = () => {
  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()
  const settings = useSettings()

  const { colors } = useAppTheme()

  const [autoplayDraft, setAutoplayDraft] = useState<number | null>(null)
  const [autoplayError, setAutoplayError] = useState<string | null>(null)

  const saveAutoplayInterval = (intervalMs: number) => {
    setAutoplayDraft(intervalMs)

    const result = databaseMutation.run(() => commands.setAutoplayInterval(intervalMs))

    if (result.ok) {
      setAutoplayDraft(null)
      setAutoplayError(null)
    } else {
      setAutoplayError(result.message)
    }
  }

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

  const autoplayIntervalMs = autoplayDraft ?? settings.data.autoplayIntervalMs

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1 }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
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
          <Text variant='titleLarge'>Autoplay</Text>

          <Text variant='bodyMedium'>
            {(autoplayIntervalMs / 1000).toLocaleString()} seconds per move
          </Text>

          <Slider
            accessibilityValue={{ text: `${autoplayIntervalMs / 1000} seconds per move` }}
            minimumValue={0}
            maximumValue={7}
            step={1}
            value={(2000 - autoplayIntervalMs) / 250}
            onValueChange={value => setAutoplayDraft(2000 - value * 250)}
            onSlidingComplete={value => saveAutoplayInterval(2000 - value * 250)}
            minimumTrackTintColor={colors.primary}
            maximumTrackTintColor={colors.outline}
            thumbTintColor={colors.primary}
            style={{ height: 44 }}
          />

          <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
            <Text variant='labelMedium'>Slow</Text>

            <Text variant='labelMedium'>Fast</Text>
          </View>

          {autoplayError && autoplayDraft !== null ? (
            <>
              <Text variant='bodyMedium' accessibilityRole='alert'>
                {autoplayError}
              </Text>

              <Button onPress={() => saveAutoplayInterval(autoplayDraft)}>
                Retry saving speed
              </Button>
            </>
          ) : null}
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
