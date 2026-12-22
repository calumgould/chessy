import { LegendList } from '@legendapp/list/react-native'
import { useLayoutEffect } from 'react'
import { View } from 'react-native'
import { ScrollView } from 'react-native-gesture-handler'
import { Text } from 'react-native-paper'
import { SafeAreaView } from 'react-native-safe-area-context'

import ActionListItem from '@/components/common/ActionListItem'
import ErrorView from '@/components/common/ErrorView'
import ExternalLink from '@/components/common/ExternalLink'
import LicenceMarkdown from '@/components/common/LicenceMarkdown'
import licences from '@/constants/licences'
import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import type { LicenceScreenProps } from '@/types/navigation'
import { acknowledgementSections, documentSections } from '@/utils/licences/documents'

const LicenceScreen = ({ navigation, route }: LicenceScreenProps) => {
  const { colors } = useAppTheme()
  const id = route.params.id
  const isThirdPartyNotices = id === 'software'
  const notice = licences.entries.find(item => item.id === id)
  const documentId = id.startsWith('document:') ? id.slice('document:'.length) : null
  const document = documentId ? licences.documents[documentId] : undefined
  const documentTitle =
    documentId === 'gpl-3.0'
      ? 'GNU GPL v3'
      : licences.entries.flatMap(item => item.documents).find(item => item.id === documentId)?.title
  const title = isThirdPartyNotices
    ? 'Third-party notices'
    : (notice?.title ?? documentTitle ?? 'Licence')

  useLayoutEffect(() => {
    navigation.setOptions({ title })
  }, [navigation, title])

  if (!isThirdPartyNotices && !notice && !document) {
    return <ErrorView title='Licence unavailable' description='Go back to About and try again.' />
  }

  const contentStyle = {
    padding: Dimens.padding.medium,
    width: '100%' as const,
    maxWidth: Dimens.contentWidth,
    alignSelf: 'center' as const,
  }

  return (
    <SafeAreaView edges={['left', 'right']} style={{ flex: 1, backgroundColor: colors.background }}>
      {isThirdPartyNotices || document ? (
        <LegendList
          key={id}
          data={
            isThirdPartyNotices
              ? acknowledgementSections(licences.entries.slice(1), licences.documents)
              : documentSections(
                  documentId!,
                  documentTitle ?? 'Licence',
                  document!,
                  licences.entries.find(entry =>
                    entry.documents.some(item => item.id === documentId)
                  )?.source
                )
          }
          keyExtractor={item => item.id}
          recycleItems={false}
          contentInsetAdjustmentBehavior='automatic'
          contentContainerStyle={contentStyle}
          ItemSeparatorComponent={() => <View style={{ height: Dimens.margin.medium }} />}
          renderItem={({ item }) => (
            <View style={{ gap: Dimens.margin.small }}>
              {item.title ? <Text variant='titleLarge'>{item.title}</Text> : null}

              {item.markdown ? (
                <LicenceMarkdown text={item.text} source={item.source} />
              ) : (
                <Text selectable variant='bodySmall'>
                  {item.text}
                </Text>
              )}
            </View>
          )}
        />
      ) : notice ? (
        <ScrollView
          contentInsetAdjustmentBehavior='automatic'
          contentContainerStyle={{ ...contentStyle, gap: Dimens.margin.large }}
        >
          <View style={{ gap: Dimens.margin.small }}>
            <Text variant='titleLarge'>{notice.title}</Text>

            <Text variant='bodyMedium' style={{ color: colors.onSurfaceVariant }}>
              {notice.license}
            </Text>

            {notice.summary ? <Text variant='bodyMedium'>{notice.summary}</Text> : null}
          </View>

          <LicenceMarkdown text={notice.attribution} source={notice.source} />

          {notice.source ? (
            <ExternalLink
              label={
                notice.id === 'pieces' || notice.id === 'icons' ? 'Artwork source' : 'Source code'
              }
              url={notice.source}
            />
          ) : null}

          {notice.links.length ? (
            <View style={{ gap: Dimens.margin.small }}>
              <Text variant='titleMedium'>Artwork licences</Text>

              <Text variant='bodySmall' style={{ color: colors.onSurfaceVariant }}>
                Full terms open in your browser.
              </Text>

              {notice.links.map(link => (
                <ExternalLink key={link.url} label={link.label} url={link.url} />
              ))}
            </View>
          ) : null}

          {notice.documents.length ? (
            <View>
              <Text variant='titleMedium'>Bundled terms & notices</Text>

              {notice.documents.map(item => (
                <ActionListItem
                  key={`${item.title}-${item.id}`}
                  label={item.id === 'gpl-3.0' ? 'GNU General Public License v3' : item.title}
                  onPress={() => navigation.push('Licence', { id: `document:${item.id}` })}
                  showChevron
                  showDivider
                />
              ))}

              {notice.id === 'chessy' ? (
                <ActionListItem
                  label='Third-party notices'
                  onPress={() => navigation.push('Licence', { id: 'software' })}
                  showChevron
                />
              ) : null}
            </View>
          ) : null}
        </ScrollView>
      ) : null}
    </SafeAreaView>
  )
}

export default LicenceScreen
