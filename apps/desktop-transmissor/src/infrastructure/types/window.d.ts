import type { LessonHistoryEntry, StreamReport } from '@mirror/shared-types'

export type ScreenAccessStatus =
  | 'granted'
  | 'denied'
  | 'restricted'
  | 'not-determined'
  | 'unknown'

export type UpdateStatusState =
  | 'checking'
  | 'available'
  | 'not-available'
  | 'downloading'
  | 'downloaded'
  | 'error'

export type UpdateStatus = {
  state: UpdateStatusState
  version?: string
  percent?: number
  releaseNotes?: string
  manualUrl?: string
  message?: string
}

declare global {
  interface Window {
    mirrorAPI?: {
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
      checkForUpdates?: () => Promise<void>
      downloadUpdate?: () => Promise<void>
      installUpdate?: () => Promise<void>
      openReleasePage?: (url?: string) => Promise<void>
      onUpdateStatus?: (callback: (status: UpdateStatus) => void) => () => void
      pickFiles: () => Promise<string[]>
      statFiles: (
        filePaths: string[]
      ) => Promise<Array<{ filePath: string; name: string; size: number }>>
      minimizeWindow: () => Promise<void>
      setContentProtection: (enabled: boolean) => Promise<boolean>
      openUploadsFolder: () => Promise<string>
      saveLessonHistory: (report: StreamReport, title?: string) => Promise<LessonHistoryEntry>
      listLessonHistory: () => Promise<LessonHistoryEntry[]>
      deleteLessonHistory: (id: string) => Promise<boolean>
      openHistoryFolder: () => Promise<string>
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

