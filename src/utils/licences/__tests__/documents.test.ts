import type { LicenceEntry } from '@/constants/licences'
import {
  acknowledgementSections,
  documentSections,
  prepareLicenceMarkdown,
  resolveLicenceLink,
} from '@/utils/licences/documents'

const source = 'https://github.com/official-stockfish/Stockfish/tree/abc123'

describe('resolveLicenceLink', () => {
  it('resolves README paths at the pinned upstream revision', () => {
    expect(resolveLicenceLink('src/README.md', source)).toBe(
      'https://github.com/official-stockfish/Stockfish/blob/abc123/src/README.md'
    )
    expect(resolveLicenceLink('https://stockfishchess.org/docs')).toBe(
      'https://stockfishchess.org/docs'
    )
  })

  it.each([
    'javascript:alert(1)',
    'file:///secret',
    'data:text/html,test',
    'mailto:someone@example.com',
    '//example.com',
    '#authors',
    'https://user:password@example.com',
    'https://',
    '/\\example.com',
  ])('does not open unsupported or unsafe destinations: %s', (href) => {
    expect(resolveLicenceLink(href, source)).toBeNull()
  })

  it('leaves relative links inert without a known document base', () => {
    expect(resolveLicenceLink('LICENSE')).toBeNull()
    expect(resolveLicenceLink('LICENSE', 'https://github.com/example/project')).toBeNull()
  })
})

describe('licence documents', () => {
  it('keeps Markdown together so reference links can cross paragraphs', () => {
    const text = '# Terms\n\nSee [source][upstream].\n\n[upstream]: https://example.com'
    expect(documentSections('readme', 'README.md', text)).toEqual([
      { id: 'readme:0', title: 'README.md', text, markdown: true, source: undefined },
    ])
  })

  it('keeps legal placeholders and indents as plain text', () => {
    const text = 'Terms\n\n    Copyright <copyright holders>\n    All rights reserved.'
    const sections = documentSections('license', 'LICENSE', text)
    expect(sections.every((section) => !section.markdown)).toBe(true)
    expect(sections.map((section) => section.text).join('\n\n')).toBe(text)
  })

  it('converts the Stockfish README wrappers without removing their text', () => {
    expect(
      prepareLicenceMarkdown(
        '<div align="center">\n<h3>Stockfish</h3>\n<strong>[Docs][docs]</strong><br>\n</div>'
      )
    ).toBe('\n### Stockfish\n\n**[Docs][docs]**\n\n')
    expect(prepareLicenceMarkdown('Copyright <copyright holders>')).toBe(
      'Copyright <copyright holders>'
    )
  })

  it('shows shared terms once while retaining each owner and document name', () => {
    const entries: LicenceEntry[] = ['First', 'Second'].map((title) => ({
      id: title,
      title,
      license: 'MIT',
      attribution: `Copyright ${title}`,
      documents: [{ id: 'mit', title: 'LICENSE' }],
      links: [],
    }))
    const sections = acknowledgementSections(entries, { mit: 'Shared terms' })
    expect(sections.filter((section) => section.text === 'Shared terms')).toHaveLength(1)
    expect(sections.find((section) => section.id === 'owners:mit')?.text).toBe(
      'First — LICENSE\nSecond — LICENSE'
    )

    for (const entry of entries) {
      expect(sections.some((section) => section.text.includes(entry.attribution))).toBe(true)
    }
  })
})
