import notices from '../../assets/licenses/notices.json'

export type LicenceEntry = {
  id: string
  title: string
  license: string
  source?: string | null
  summary?: string
  attribution: string
  documents: { title: string; id: string }[]
  links: { label: string; url: string }[]
}

const licences: {
  entries: LicenceEntry[]
  documents: Record<string, string>
} = notices

export default licences
