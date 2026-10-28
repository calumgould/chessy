import Slider from '@react-native-community/slider'
import { useState } from 'react'
import { Linking, StyleSheet, View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { Divider, Menu, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import ActionListItem from '@/components/common/ActionListItem'
import Button from '@/components/common/Button'
import ErrorView from '@/components/common/ErrorView'
import LoadingView from '@/components/common/LoadingView'
import VectorIcon from '@/components/common/VectorIcon'
import stockfish from '@/constants/stockfish'
import useBoardCommands from '@/hooks/data/useBoardCommands'
import useDatabaseMutation from '@/hooks/data/useDatabaseMutation'
import useSettings from '@/hooks/data/useSettings'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { SettingsScreenProps } from '@/types/navigation'
import type { AnalysisProfile } from '@/types/settings'

import { version } from '../../package.json'

const strengthLabels = {
  quick: 'Fast',
  standard: 'Standard',
  deep: 'Deep',
} satisfies Record<AnalysisProfile, string>

const SettingsScreen = ({ navigation }: SettingsScreenProps) => {
  const commands = useBoardCommands()
  const databaseMutation = useDatabaseMutation()
  const settings = useSettings()

  const { colors } = useAppTheme()

  const [strengthMenuVisible, setStrengthMenuVisible] = useState(false)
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
    setStrengthMenuVisible(false)
    databaseMutation.run(() => commands.setAnalysisProfile(profile))
  }

  const changeArrow = (value: boolean) => {
    databaseMutation.run(() => commands.setShowSuggestionArrow(value))
  }

  const openPrivacyPolicy = async () => {
    try {
      await Linking.openURL('https://calumgould.com/chessy/privacy')
    } catch {}
  }

  if (settings.status === 'error') {
    return <ErrorView onRetry={settings.retry} />
  }

  if (settings.status !== 'ready') {
    return <LoadingView />
  }

  const autoplayIntervalMs = autoplayDraft ?? settings.data.autoplayIntervalMs

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        showsHorizontalScrollIndicator={false}
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={{
          padding: Dimens.padding.medium,
          gap: Dimens.margin.large,
          width: '100%',
          maxWidth: Dimens.contentWidth,
          alignSelf: 'center',
        }}
      >
        <View style={styles.section}>
          <Text variant='titleMedium' style={styles.heading}>
            Analysis
          </Text>

          <View>
            <ActionListItem
              label='Chess engine'
              leftItem={{ type: 'icon', icon: 'memory' }}
              rightItem={{ type: 'dropdown', value: stockfish.displayName }}
              disabled
            />

            <Menu
              visible={strengthMenuVisible}
              onDismiss={() => setStrengthMenuVisible(false)}
              anchorPosition='bottom'
              anchor={
                <ActionListItem
                  label='Strength'
                  leftItem={{ type: 'icon', icon: 'speedometer' }}
                  rightItem={{
                    type: 'dropdown',
                    value: strengthLabels[settings.data.analysisProfile],
                  }}
                  onPress={() => setStrengthMenuVisible(true)}
                />
              }
            >
              {(['quick', 'standard', 'deep'] satisfies AnalysisProfile[]).map(profile => (
                <Menu.Item
                  key={profile}
                  testID={`analysis-profile-${profile}`}
                  title={strengthLabels[profile]}
                  trailingIcon={settings.data.analysisProfile === profile ? 'check' : undefined}
                  onPress={() => changeProfile(profile)}
                />
              ))}
            </Menu>

            <ActionListItem
              label='Suggestion arrow'
              leftItem={{ type: 'icon', icon: 'arrow-top-right' }}
              onPress={() => changeArrow(!settings.data.showSuggestionArrow)}
              rightItem={{
                type: 'switch',
                testID: 'suggestion-arrow-toggle',
                value: settings.data.showSuggestionArrow,
                onValueChange: changeArrow,
              }}
            />
          </View>
        </View>

        <Divider />

        <View style={styles.section}>
          <Text variant='titleMedium' style={styles.heading}>
            Autoplay
          </Text>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: Dimens.margin.medium,
              paddingVertical: Dimens.padding.small,
            }}
          >
            <VectorIcon name='timer-outline' color={colors.onSurfaceVariant} />

            <Text variant='bodyMedium' style={{ color: colors.onSurfaceVariant }}>
              {(autoplayIntervalMs / 1000).toLocaleString()} seconds per move
            </Text>
          </View>

          <Slider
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
              <Text variant='bodyMedium'>{autoplayError}</Text>

              <Button onPress={() => saveAutoplayInterval(autoplayDraft)}>
                Retry saving speed
              </Button>
            </>
          ) : null}
        </View>

        <Divider />

        <View>
          <View style={styles.section}>
            <Text variant='titleMedium' style={styles.heading}>
              Sounds &amp; haptics
            </Text>

            <View>
              <ActionListItem
                label='Move sounds'
                leftItem={{ type: 'icon', icon: 'volume-high' }}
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
                leftItem={{ type: 'icon', icon: 'vibrate' }}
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
            </View>
          </View>

          <Divider />

          <View>
            <ActionListItem
              label='About'
              leftItem={{ type: 'icon', icon: 'book-open-page-variant' }}
              onPress={() => navigation.navigate('Credits')}
              showChevron
              showDivider
            />

            <ActionListItem
              label='Privacy policy'
              leftItem={{ type: 'icon', icon: 'shield-lock-outline' }}
              onPress={openPrivacyPolicy}
              showChevron
            />
          </View>
        </View>

        <View style={styles.footer}>
          <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
            Version {version}
          </Text>

          <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
            Built by Calum Gould
          </Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

const styles = StyleSheet.create({
  section: {
    gap: Dimens.margin.small,
  },
  heading: {
    fontWeight: '600',
  },
  footer: {
    alignItems: 'center',
    gap: Dimens.margin.small,
    paddingVertical: Dimens.padding.medium,
  },
})

export default SettingsScreen
