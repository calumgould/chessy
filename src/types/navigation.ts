import type { NavigatorScreenParams } from '@react-navigation/native'
import type { NativeStackScreenProps } from '@react-navigation/native-stack'

export type BoardsStackParamList = {
  BoardsList: undefined
  AnalysisBoard: undefined
  MoveHistory: undefined
}

export type SettingsStackParamList = { Preferences: undefined }

export type HomeTabsParamList = {
  Boards: NavigatorScreenParams<BoardsStackParamList> | undefined
  Settings: NavigatorScreenParams<SettingsStackParamList> | undefined
  NewBoard: undefined
}

export type BoardsScreenProps = NativeStackScreenProps<BoardsStackParamList, 'BoardsList'>

export type AnalysisScreenProps = NativeStackScreenProps<BoardsStackParamList, 'AnalysisBoard'>
