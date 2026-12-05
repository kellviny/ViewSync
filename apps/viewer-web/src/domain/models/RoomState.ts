export type RoomMode = 'normal' | 'institutional'

export type RoomState = {
  isStreaming: boolean
  connectedCount: number
  activeViewersCount: number
  roomMode?: RoomMode
  config?: {
    hasPassword?: boolean
    producerId?: string
    roomMode?: RoomMode
  } | null
  hostId?: string | null
}
