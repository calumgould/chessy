import type analysisProfiles from '@/constants/settings'

export type AnalysisProfile = keyof typeof analysisProfiles

export type Preferences = {
  analysisProfile: AnalysisProfile
  showSuggestionArrow: boolean
  moveSounds: boolean
  moveHaptics: boolean
}
