import type { Preferences } from '@/types/settings'

export const analysisProfiles = {
  quick: { label: 'Quick', nodes: 25000 },
  standard: { label: 'Standard', nodes: 100000 },
  deep: { label: 'Deep', nodes: 1000000 },
} as const

export const defaultPreferences: Preferences = {
  analysisProfile: 'standard',
  showSuggestionArrow: true,
}
