import type { AppMode } from './RoomState'

export type ServerInfo = {
  ip: string
  port: number
  network?: string
  hostname?: string
  ipUrl?: string
  mdnsUrl?: string
  mdnsActive?: boolean
  appMode?: AppMode
}
