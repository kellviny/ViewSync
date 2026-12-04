import type { IpcRendererEvent } from 'electron'
import type { UpdateStatusPayload } from './main/autoUpdater'

const { ipcRenderer, contextBridge } = require('electron')

contextBridge.exposeInMainWorld('mirrorAPI', {
  signalingPort: Number(process.env.SIGNALING_PORT || 3000),
  getSignalingPort: () => ipcRenderer.invoke('get-signaling-port'),
  getDesktopSources: () => ipcRenderer.invoke('get-desktop-sources'),
  getNetworkInfo: () => ipcRenderer.invoke('get-network-info'),
  getScreenAccessStatus: () => ipcRenderer.invoke('get-screen-access-status'),
  requestScreenAccess: (openSettings: boolean) =>
    ipcRenderer.invoke('request-screen-access', openSettings),
  restartApp: () => ipcRenderer.invoke('restart-app'),
  setContentProtection: (enable: boolean) =>
    ipcRenderer.invoke('set-content-protection', enable),
  getUpdateStatus: () => ipcRenderer.invoke('get-update-status'),
  checkForUpdates: () => ipcRenderer.invoke('check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('download-update'),
  quitAndInstallUpdate: () => ipcRenderer.invoke('quit-and-install-update'),
  openExternalUrl: (url: string) => ipcRenderer.invoke('open-external-url', url),
  onUpdateStatus: (cb: (status: UpdateStatusPayload) => void) => {
    const listener = (_event: IpcRendererEvent, status: UpdateStatusPayload) => {
      cb(status)
    }
    ipcRenderer.on('updater:status', listener)
    return () => {
      ipcRenderer.removeListener('updater:status', listener)
    }
  },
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
