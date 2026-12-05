export type RoomMode = 'normal' | 'institutional'

export type StreamConfig = {
  fps: number
  hasPassword: boolean
  roomMode?: RoomMode
  producerId: string
}

