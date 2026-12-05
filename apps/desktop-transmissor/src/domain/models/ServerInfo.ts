export type ServerInfo = {
  ip: string
  port: number
  hostname?: string
  mdnsUrl?: string
  ipUrl?: string
  network?: string
  interfaces?: { name: string; ip: string }[]
  adminToken?: string
}
