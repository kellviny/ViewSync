import { app, BrowserWindow, ipcMain, shell } from 'electron'
import { autoUpdater } from 'electron-updater'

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

const RELEASE_URL = 'https://github.com/kellviny/ViewSync/releases/latest'

const isSafeExternalUrl = (rawUrl: unknown): rawUrl is string => {
  if (typeof rawUrl !== 'string' || rawUrl.trim().length === 0) {
    return false
  }

  try {
    const parsed = new URL(rawUrl)
    return parsed.protocol === 'http:' || parsed.protocol === 'https:'
  } catch {
    return false
  }
}

const formatUpdaterError = (error: unknown, fallbackMessage?: string): string => {
  const raw =
    fallbackMessage ||
    (error instanceof Error ? error.message : typeof error === 'string' ? error : '')

  if (!raw) {
    return 'Não foi possível verificar atualizações no momento.'
  }

  if (/ENOTFOUND|ECONNREFUSED|ETIMEDOUT|ERR_INTERNET_DISCONNECTED|ERR_NAME_NOT_RESOLVED/i.test(raw)) {
    return 'Sem conexão com a internet para consultar novas versões no GitHub.'
  }

  return raw.split('\n')[0].slice(0, 220)
}

export class AutoUpdaterService {
  private readonly isPortable = Boolean(process.env.PORTABLE_EXECUTABLE_FILE)
  private readonly canAutoInstall =
    app.isPackaged && process.platform === 'win32' && !this.isPortable

  private status: UpdateStatusPayload = {
    state: 'idle',
    currentVersion: app.getVersion(),
    isPortable: this.isPortable,
    canAutoInstall: this.canAutoInstall,
    releaseUrl: RELEASE_URL,
  }

  private initialized = false
  private silentCheckInFlight = false

  public initialize(): void {
    if (this.initialized) return
    this.initialized = true

    autoUpdater.logger = null
    autoUpdater.autoDownload = this.canAutoInstall
    autoUpdater.autoInstallOnAppQuit = this.canAutoInstall

    this.subscribeUpdaterEvents()
    this.registerIpcHandlers()

    if (app.isPackaged) {
      const startupTimer = setTimeout(() => {
        void this.checkForUpdates({ silent: true })
      }, 5000)
      startupTimer.unref?.()
    }
  }

  public getStatus(): UpdateStatusPayload {
    return { ...this.status }
  }

  private updateStatus(patch: Partial<UpdateStatusPayload>): UpdateStatusPayload {
    this.status = {
      ...this.status,
      ...patch,
      currentVersion: app.getVersion(),
      isPortable: this.isPortable,
      canAutoInstall: this.canAutoInstall,
      releaseUrl: RELEASE_URL,
    }

    const snapshot = this.getStatus()
    for (const win of BrowserWindow.getAllWindows()) {
      if (!win.isDestroyed()) {
        win.webContents.send('updater:status', snapshot)
      }
    }

    return snapshot
  }

  private subscribeUpdaterEvents(): void {
    autoUpdater.on('checking-for-update', () => {
      this.updateStatus({
        state: 'checking',
        message: undefined,
      })
    })

    autoUpdater.on('update-available', (info) => {
      this.silentCheckInFlight = false
      this.updateStatus({
        state: 'available',
        availableVersion: info.version,
        percent: this.canAutoInstall ? 0 : undefined,
        message: undefined,
      })
    })

    autoUpdater.on('update-not-available', (info) => {
      this.silentCheckInFlight = false
      this.updateStatus({
        state: 'not-available',
        availableVersion: info?.version,
        percent: undefined,
        message: undefined,
      })
    })

    autoUpdater.on('download-progress', (progress) => {
      this.silentCheckInFlight = false
      this.updateStatus({
        state: 'downloading',
        percent: Math.min(100, Math.max(0, Math.round(progress.percent))),
        message: undefined,
      })
    })

    autoUpdater.on('update-downloaded', (event) => {
      this.silentCheckInFlight = false
      this.updateStatus({
        state: 'downloaded',
        availableVersion: event.version,
        percent: 100,
        message: undefined,
      })
    })

    autoUpdater.on('error', (error, message) => {
      if (this.silentCheckInFlight) {
        this.silentCheckInFlight = false
        this.updateStatus({
          state: 'idle',
          message: undefined,
        })
        return
      }

      this.updateStatus({
        state: 'error',
        message: formatUpdaterError(error, message),
      })
    })
  }

  public async checkForUpdates(options?: { silent?: boolean }): Promise<UpdateStatusPayload> {
    if (!app.isPackaged) {
      return this.updateStatus({
        state: 'dev',
        message: 'Atualização automática disponível apenas na versão instalada/empacotada.',
      })
    }

    if (this.status.state === 'checking' || this.status.state === 'downloading') {
      return this.getStatus()
    }

    const silent = Boolean(options?.silent)
    this.silentCheckInFlight = silent

    try {
      await autoUpdater.checkForUpdates()
    } catch (error) {
      if (silent) {
        this.silentCheckInFlight = false
        return this.updateStatus({
          state: 'idle',
          message: undefined,
        })
      }

      return this.updateStatus({
        state: 'error',
        message: formatUpdaterError(error),
      })
    } finally {
      this.silentCheckInFlight = false
    }

    return this.getStatus()
  }

  public async downloadUpdate(): Promise<UpdateStatusPayload> {
    if (!this.canAutoInstall) {
      await shell.openExternal(RELEASE_URL)
      return this.getStatus()
    }

    try {
      this.updateStatus({
        state: 'downloading',
        percent: this.status.percent ?? 0,
        message: undefined,
      })
      await autoUpdater.downloadUpdate()
    } catch (error) {
      return this.updateStatus({
        state: 'error',
        message: formatUpdaterError(error),
      })
    }

    return this.getStatus()
  }

  public async quitAndInstall(): Promise<void> {
    if (this.canAutoInstall) {
      autoUpdater.quitAndInstall(false, true)
      return
    }

    await shell.openExternal(RELEASE_URL)
  }

  private registerIpcHandlers(): void {
    ipcMain.removeHandler('get-update-status')
    ipcMain.removeHandler('check-for-updates')
    ipcMain.removeHandler('download-update')
    ipcMain.removeHandler('quit-and-install-update')
    ipcMain.removeHandler('open-external-url')

    ipcMain.handle('get-update-status', () => {
      return this.getStatus()
    })

    ipcMain.handle('check-for-updates', async () => {
      return this.checkForUpdates({ silent: false })
    })

    ipcMain.handle('download-update', async () => {
      return this.downloadUpdate()
    })

    ipcMain.handle('quit-and-install-update', async () => {
      await this.quitAndInstall()
    })

    ipcMain.handle('open-external-url', async (_event, url: unknown) => {
      if (!isSafeExternalUrl(url)) {
        return false
      }
      await shell.openExternal(url)
      return true
    })
  }
}

const autoUpdaterService = new AutoUpdaterService()

export const initializeAutoUpdater = (): void => {
  autoUpdaterService.initialize()
}
