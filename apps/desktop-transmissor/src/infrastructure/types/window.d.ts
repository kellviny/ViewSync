export type ScreenAccessStatus =
  | 'granted'
  | 'denied'
  | 'restricted'
  | 'not-determined'
  | 'unknown'

export type UpdateState =
  | 'idle'
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error'
  | 'dev'

export type UpdateStatusPayload = {
  state: UpdateState
  currentVersion: string
  availableVersion?: string
  percent?: number
  isPortable: boolean
  canAutoInstall: boolean
  releaseUrl: string
  message?: string
}

declare global {
  interface Window {
    mirrorAPI?: {
      signalingPort: number
      getSignalingPort: () => Promise<number>
      getDesktopSources: () => Promise<
        Array<{
          id: string
          name: string
          thumbnail: string
        }>
      >
      getNetworkInfo?: () => Promise<unknown>
      getScreenAccessStatus?: () => Promise<ScreenAccessStatus>
      requestScreenAccess?: (openSettings: boolean) => Promise<ScreenAccessStatus>
      restartApp?: () => Promise<void>
      setContentProtection?: (enable: boolean) => Promise<boolean>
      getUpdateStatus: () => Promise<UpdateStatusPayload>
      checkForUpdates: () => Promise<UpdateStatusPayload>
      downloadUpdate: () => Promise<UpdateStatusPayload>
      quitAndInstallUpdate: () => Promise<void>
      openExternalUrl: (url: string) => Promise<boolean>
      onUpdateStatus: (cb: (status: UpdateStatusPayload) => void) => () => void
    }
    ipcRenderer?: {
      on: (channel: string, listener: (...args: any[]) => void) => unknown
      off: (channel: string, listener: (...args: any[]) => void) => unknown
      send: (channel: string, ...args: any[]) => unknown
      invoke: (channel: string, ...args: any[]) => Promise<any>
      getDesktopSources?: () => Promise<any>
    }
  }
}

export {}
