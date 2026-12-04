import type { AppMode } from './StreamConfig'

export type ViewerPresence = {
  socketId?: string
  enrollment: string
  name: string
  isViewing: boolean
  isOnline?: boolean
  isAuthorized?: boolean
}

export type RoomState = {
  isStreaming?: boolean
  connectedCount: number
  activeViewersCount: number
  appMode?: AppMode
  viewers: ViewerPresence[]
}


