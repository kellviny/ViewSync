import type { LessonHistoryEntry, StreamReport } from '@mirror/shared-types'
import type { UpdateStatus } from './main/autoUpdater'

const { ipcRenderer, contextBridge } = require('electron');

contextBridge.exposeInMainWorld('mirrorAPI', {
  getDesktopSources: () => ipcRenderer.invoke('get-desktop-sources'),
  getNetworkInfo: () => ipcRenderer.invoke('get-network-info'),
  getScreenAccessStatus: () => ipcRenderer.invoke('get-screen-access-status'),
  requestScreenAccess: (openSettings: boolean) =>
    ipcRenderer.invoke('request-screen-access', openSettings),
  restartApp: () => ipcRenderer.invoke('restart-app'),
  checkForUpdates: () => ipcRenderer.invoke('update:check'),
  downloadUpdate: () => ipcRenderer.invoke('update:download'),
  installUpdate: () => ipcRenderer.invoke('update:install'),
  openReleasePage: (url?: string) => ipcRenderer.invoke('update:open-release', url),
  onUpdateStatus: (callback: (status: UpdateStatus) => void) => {
    const wrappedListener = (_event: unknown, status: UpdateStatus) => callback(status)
    ipcRenderer.on('update:status', wrappedListener)
    return () => ipcRenderer.removeListener('update:status', wrappedListener)
  },
  pickFiles: () => ipcRenderer.invoke('files:pick'),
  saveLessonHistory: (report: StreamReport, title?: string): Promise<LessonHistoryEntry> =>
    ipcRenderer.invoke('history:save', report, title),
  listLessonHistory: (): Promise<LessonHistoryEntry[]> => ipcRenderer.invoke('history:list'),
  deleteLessonHistory: (id: string): Promise<boolean> =>
    ipcRenderer.invoke('history:delete', id),
  openHistoryFolder: (): Promise<string> => ipcRenderer.invoke('history:open-folder'),
})
contextBridge.exposeInMainWorld('ipcRenderer', {
  on(channel: string, listener: (...args: any[]) => void) {
    const wrappedListener = (_event: any, ...args: any[]) => listener(...args)
    ipcRenderer.on(channel, wrappedListener)
    return () => ipcRenderer.removeListener(channel, wrappedListener)
  },
  off(channel: string, listener: (...args: any[]) => void) {
    ipcRenderer.removeListener(channel, listener)
  },
  send(channel: string, ...args: any[]) {
    ipcRenderer.send(channel, ...args)
  },
  invoke(channel: string, ...args: any[]) {
    return ipcRenderer.invoke(channel, ...args)
  },
})