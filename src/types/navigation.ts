import type { CompositeScreenProps, NavigatorScreenParams } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'

export type BoardsStackParamList = {
  BoardsList: undefined
  MoveHistory: undefined
}

export type ReviewStackParamList = {
  ReviewGames: undefined
}

export type ReviewGamesScreenProps = CompositeScreenProps<
  NativeStackScreenProps<ReviewStackParamList, 'ReviewGames'>,
  NativeStackScreenProps<RootStackParamList>
>

export type ReviewModalStackParamList = {
  ReviewContent: RootStackParamList['GameReview']
}

export type GameReviewScreenProps = CompositeScreenProps<
  NativeStackScreenProps<ReviewModalStackParamList, 'ReviewContent'>,
  NativeStackScreenProps<RootStackParamList>
>

export type SettingsStackParamList = {
  Preferences: undefined
  Credits: undefined
  Licence: { id: string }
}

export type SettingsScreenProps = NativeStackScreenProps<SettingsStackParamList, 'Preferences'>

export type CreditsScreenProps = NativeStackScreenProps<SettingsStackParamList, 'Credits'>

export type LicenceScreenProps = NativeStackScreenProps<SettingsStackParamList, 'Licence'>

export type HomeTabsParamList = {
  Boards: NavigatorScreenParams<BoardsStackParamList> | undefined
  Review: NavigatorScreenParams<ReviewStackParamList> | undefined
  Settings: NavigatorScreenParams<SettingsStackParamList> | undefined
  NewBoard: undefined
}

export type RootStackParamList = {
  HomeTabs: NavigatorScreenParams<HomeTabsParamList>
  AnalysisBoard: undefined
  GameReview: { boardId: string; entryIntent?: string }
}

export type BoardsScreenProps = CompositeScreenProps<
  NativeStackScreenProps<BoardsStackParamList, 'BoardsList'>,
  NativeStackScreenProps<RootStackParamList>
>

export type BoardModalStackParamList = {
  BoardContent: undefined
}

export type AnalysisScreenProps = CompositeScreenProps<
  NativeStackScreenProps<BoardModalStackParamList, 'BoardContent'>,
  NativeStackScreenProps<RootStackParamList>
>
