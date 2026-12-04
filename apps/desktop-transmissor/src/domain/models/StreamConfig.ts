export type AppMode = 'normal' | 'institutional'

export type StreamConfig = {
  fps: number
  hasPassword: boolean
  producerId: string
  appMode?: AppMode
}


