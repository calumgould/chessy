import type { LicenceEntry } from '@/constants/licences'

export type LicenceSection = {
  id: string
  title?: string
  text: string
  markdown: boolean
  source?: string | null
}

export const prepareLicenceMarkdown = (text: string) =>
  text
    .replace(/<\/?div(?:\s+align="center")?>/gi, '')
    .replace(/<h3>/gi, '### ')
    .replace(/<\/h3>/gi, '\n')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/?strong>/gi, '**')

export const resolveLicenceLink = (href: string, source?: string | null): string | null => {
  try {
    if (/^https?:\/\//i.test(href)) {
      const url = new URL(href)

      return url.username || url.password ? null : url.href
    }

    if (/^[a-z][a-z\d+.-]*:/i.test(href) || href.startsWith('//') || href.startsWith('#')) {
      return null
    }

    if (!source || !/^https:\/\/github\.com\/[^/]+\/[^/]+\/tree\/[^/]+(?:\/|$)/.test(source)) {
      return null
    }

    const url = new URL(href, `${source.replace('/tree/', '/blob/').replace(/\/$/, '')}/`)

    return url.protocol === 'https:' && url.hostname === 'github.com' ? url.href : null
  } catch {
    return null
  }
}

export const documentSections = (
  id: string,
  title: string,
  text: string,
  source?: string | null
): LicenceSection[] => {
  const markdown = /\.md$/i.test(title)

  return (markdown ? [text] : text.split(/\n\n+/)).map((part, index) => ({
    id: `${id}:${index}`,
    title: index === 0 ? title : undefined,
    text: part,
    markdown,
    source,
  }))
}

export const acknowledgementSections = (
  entries: LicenceEntry[],
  documents: Record<string, string>
): LicenceSection[] => {
  const sections: LicenceSection[] = []
  const owners = new Map<string, { entry: LicenceEntry; title: string }[]>()

  for (const entry of entries) {
    sections.push({
      id: entry.id,
      title: entry.title,
      text: [
        entry.license,
        entry.attribution,
        entry.source,
        ...entry.links.map((link) => `[${link.label}](${link.url})`),
      ]
        .filter(Boolean)
        .join('\n\n'),
      markdown: true,
      source: entry.source,
    })

    for (const document of entry.documents) {
      const references = owners.get(document.id) ?? []
      references.push({ entry, title: document.title })
      owners.set(document.id, references)
    }
  }

  for (const [id, references] of owners) {
    const first = references[0]
    sections.push({
      id: `owners:${id}`,
      title: first.title,
      text: references.map(({ entry, title }) => `${entry.title} — ${title}`).join('\n'),
      markdown: false,
    })
    sections.push(
      ...documentSections(id, first.title, documents[id], first.entry.source).map((section) => ({
        ...section,
        title: undefined,
      }))
    )
  }

  return sections
}
