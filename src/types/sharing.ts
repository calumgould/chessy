export type SharedPgnDraft = {
  id: string
  pgn: string
  error: string | null
}

export type IncomingShare = {
  type: string | null
  text?: string | null
  webUrl?: string | null
  files:
    | {
        path: string
        fileName: string
        mimeType: string
        size: number | null
      }[]
    | null
}

export type ReadSharedFile = (uri: string, limit: number) => Promise<Uint8Array>

export type DeleteSharedFile = (uri: string) => void
