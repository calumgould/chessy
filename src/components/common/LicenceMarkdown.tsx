import { useState } from 'react'
import { Linking, View } from 'react-native'
import Markdown, { MarkdownIt, type ASTNode, type RenderRules } from 'react-native-markdown-display'
import { Button, Text } from 'react-native-paper'

import useAppTheme from '@/hooks/theme/useAppTheme'
import Dimens from '@/theme/dimens'
import { prepareLicenceMarkdown, resolveLicenceLink } from '@/utils/licences/documents'

const markdownIt = new MarkdownIt({ html: false, typographer: false, linkify: true })

const hasVisibleContent = (node: ASTNode): boolean => {
  if (['image', 'blocklink', 'softbreak', 'hardbreak'].includes(node.type)) return false

  return node.children.length > 0
    ? node.children.some(hasVisibleContent)
    : node.content.trim().length > 0
}

const LicenceMarkdown = ({ text, source }: { text: string; source?: string | null }) => {
  const { colors, fonts } = useAppTheme()

  const [failedUrl, setFailedUrl] = useState<string | null>(null)

  const openLink = async (url: string) => {
    setFailedUrl(null)

    try {
      await Linking.openURL(url)
    } catch {
      setFailedUrl(url)
    }
  }

  const rules: RenderRules = {
    image: () => null,
    blocklink: () => null,
    paragraph: (node, children, _parents, styles) =>
      hasVisibleContent(node) ? (
        <View key={node.key} style={styles._VIEW_SAFE_paragraph}>
          {children}
        </View>
      ) : null,
    textgroup: (node, children, _parents, styles, inheritedStyles = {}) =>
      hasVisibleContent(node) ? (
        <Text key={node.key} selectable style={[inheritedStyles, styles.textgroup]}>
          {children}
        </Text>
      ) : null,
    softbreak: (node, _children, _parents, styles) => (
      <Text key={node.key} selectable style={styles.softbreak}>
        {' '}
      </Text>
    ),
    link: (node, children, _parents, styles) => {
      const url = resolveLicenceLink(node.attributes.href, source)

      return (
        <Text
          key={node.key}
          selectable
          style={url ? styles.link : undefined}
          onPress={url ? () => void openLink(url) : undefined}
        >
          {children}
        </Text>
      )
    },
  }

  for (const type of ['text', 'strong', 'em', 's', 'code_inline', 'code_block', 'fence']) {
    rules[type] = (node, children, _parents, styles, inheritedStyles = {}) => (
      <Text key={node.key} selectable style={[inheritedStyles, styles[type]]}>
        {node.content || children}
      </Text>
    )
  }

  return (
    <View>
      <Markdown
        markdownit={markdownIt}
        rules={rules}
        style={{
          body: { ...fonts.bodyMedium, color: colors.onSurface },
          heading1: { ...fonts.headlineMedium, marginVertical: Dimens.margin.medium },
          heading2: { ...fonts.titleLarge, marginVertical: Dimens.margin.medium },
          heading3: { ...fonts.titleMedium, marginVertical: Dimens.margin.small },
          heading4: fonts.titleSmall,
          heading5: fonts.titleSmall,
          heading6: fonts.titleSmall,
          link: { color: colors.primary },
          blockquote: { backgroundColor: colors.surfaceVariant, borderColor: colors.outline },
          code_inline: { backgroundColor: colors.surfaceVariant, color: colors.onSurfaceVariant },
          code_block: { backgroundColor: colors.surfaceVariant, color: colors.onSurfaceVariant },
          fence: { backgroundColor: colors.surfaceVariant, color: colors.onSurfaceVariant },
          hr: { backgroundColor: colors.outline },
          table: { borderColor: colors.outline },
          tr: { borderColor: colors.outline },
        }}
      >
        {prepareLicenceMarkdown(text)}
      </Markdown>

      {failedUrl ? (
        <View style={{ gap: Dimens.margin.small }}>
          <Text variant='bodySmall' style={{ color: colors.error }}>
            Could not open this link. Try again or copy the address into your browser.
          </Text>

          <Text selectable variant='bodySmall'>
            {failedUrl}
          </Text>

          <Button onPress={() => void openLink(failedUrl)}>Try again</Button>
        </View>
      ) : null}
    </View>
  )
}

export default LicenceMarkdown
