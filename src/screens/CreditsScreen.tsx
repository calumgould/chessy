import { View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { Divider, Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import ActionListItem from '@/components/common/ActionListItem'
import ExternalLink from '@/components/common/ExternalLink'
import licences from '@/constants/licences'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { CreditsScreenProps } from '@/types/navigation'

const CreditsScreen = ({ navigation }: CreditsScreenProps) => {
  const { colors } = useAppTheme()
  const app = licences.entries[0]

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      <ScrollView
        contentInsetAdjustmentBehavior='automatic'
        contentContainerStyle={{
          padding: Dimens.padding.medium,
          gap: Dimens.margin.large,
          width: '100%',
          maxWidth: Dimens.contentWidth,
          alignSelf: 'center',
        }}
      >
        <View style={{ gap: Dimens.margin.small }}>
          <Text variant='headlineMedium'>Chessy</Text>

          <Text variant='bodyMedium' style={{ color: colors.onSurfaceVariant }}>
            Copyright © 2026 Calum Gould.
          </Text>

          <Text variant='bodyMedium'>
            Free software. You may redistribute and modify the app code under GPL version 3 or
            later. Chessy comes without warranty.
          </Text>
        </View>

        <View>
          <Text variant='titleSmall' style={{ color: colors.onSurfaceVariant }}>
            Made with
          </Text>

          {licences.entries
            .filter(entry => entry.id === 'stockfish' || entry.id === 'pieces')
            .map(credit => (
              <ActionListItem
                key={credit.id}
                label={credit.title}
                subtitle={credit.summary}
                onPress={() => navigation.navigate('Licence', { id: credit.id })}
                showChevron
                showDivider
              />
            ))}
        </View>

        <View style={{ gap: Dimens.margin.small }}>
          <ActionListItem
            label='App licence'
            onPress={() => navigation.navigate('Licence', { id: 'chessy' })}
            showChevron
          />

          <ActionListItem
            label='Acknowledgements'
            onPress={() => navigation.navigate('Licence', { id: 'software' })}
            showChevron
          />

          <Divider />

          {app.source ? <ExternalLink label='Source code' url={app.source} /> : null}
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}

export default CreditsScreen
