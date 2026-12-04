import type { AppMode } from './StreamConfig'

export type ServerInfo = {
  ip: string
  port: number
  network?: string
  hostname?: string
  ipUrl?: string
  mdnsUrl?: string
  mdnsActive?: boolean
  appMode?: AppMode
  interfaces?: { name: string; ip: string }[]
  adminToken?: string
}

