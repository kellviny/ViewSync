export type AppMode = 'normal' | 'institutional'

export type RoomState = {
  isStreaming: boolean
  connectedCount: number
  activeViewersCount: number
  appMode?: AppMode
  config?: {
    hasPassword?: boolean
    producerId?: string
    appMode?: AppMode
  } | null
  hostId?: string | null
}

