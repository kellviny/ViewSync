import { app, type BrowserWindow, ipcMain, shell } from 'electron'
import { autoUpdater, type ProgressInfo, type UpdateInfo } from 'electron-updater'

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

const MANUAL_RELEASE_URL = 'https://github.com/kellviny/ViewSync/releases/latest'
const INITIAL_CHECK_DELAY_MS = 10_000

let currentGetWindow: () => BrowserWindow | null = () => null
let initialized = false
let ipcRegistered = false
let silentCheckInFlight = false
let latestAvailableVersion: string | undefined
let latestReleaseNotes: string | undefined

const isManualUpdateEnvironment = (): boolean =>
  Boolean(process.env.PORTABLE_EXECUTABLE_DIR) || process.platform === 'darwin'

const formatReleaseNotes = (notes: UpdateInfo['releaseNotes']): string | undefined => {
  if (!notes) return undefined
  if (typeof notes === 'string') return notes

  return notes
    .map((entry) => (entry.note ? `${entry.version}: ${entry.note}` : entry.version))
    .join('\n')
}

const sendStatus = (status: UpdateStatus): void => {
  const win = currentGetWindow()
  if (!win || win.isDestroyed()) return
  win.webContents.send('update:status', status)
}

const registerUpdateIpcHandlers = (): void => {
  if (ipcRegistered) return
  ipcRegistered = true

  ipcMain.removeHandler('update:check')
  ipcMain.removeHandler('update:download')
  ipcMain.removeHandler('update:install')
  ipcMain.removeHandler('update:open-release')

  ipcMain.handle('update:check', async () => {
    if (!app.isPackaged) return

    silentCheckInFlight = false
    await autoUpdater.checkForUpdates().catch(() => null)
  })

  ipcMain.handle('update:download', async () => {
    if (!app.isPackaged) return

    if (isManualUpdateEnvironment()) {
      await shell.openExternal(MANUAL_RELEASE_URL)
      return
    }

    sendStatus({
      state: 'downloading',
      version: latestAvailableVersion,
      percent: 0,
      releaseNotes: latestReleaseNotes,
    })

    await autoUpdater.downloadUpdate().catch(() => undefined)
  })

  ipcMain.handle('update:install', () => {
    if (!app.isPackaged) return
    autoUpdater.quitAndInstall()
  })

  ipcMain.handle('update:open-release', (_event, url?: string) => {
    const targetUrl =
      typeof url === 'string' && url.startsWith('https://github.com/kellviny/ViewSync/')
        ? url
        : MANUAL_RELEASE_URL
    return shell.openExternal(targetUrl)
  })
}

/**
 * Inicializa o sistema de auto-atualização via GitHub Releases quando empacotado.
 * A verificação inicial roda ~10s após a inicialização e ignora falhas de rede silenciosamente.
 */
export const initAutoUpdater = (getWindow: () => BrowserWindow | null): void => {
  currentGetWindow = getWindow
  registerUpdateIpcHandlers()

  if (!app.isPackaged || initialized) return
  initialized = true

  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = true

  autoUpdater.on('checking-for-update', () => {
    if (silentCheckInFlight) return
    sendStatus({ state: 'checking' })
  })

  autoUpdater.on('update-available', (info: UpdateInfo) => {
    latestAvailableVersion = info.version
    latestReleaseNotes = formatReleaseNotes(info.releaseNotes)

    sendStatus({
      state: 'available',
      version: info.version,
      releaseNotes: latestReleaseNotes,
      ...(isManualUpdateEnvironment() ? { manualUrl: MANUAL_RELEASE_URL } : {}),
    })
  })

  autoUpdater.on('update-not-available', (info: UpdateInfo) => {
    if (silentCheckInFlight) return
    sendStatus({
      state: 'not-available',
      version: info.version,
    })
  })

  autoUpdater.on('download-progress', (progress: ProgressInfo) => {
    sendStatus({
      state: 'downloading',
      version: latestAvailableVersion,
      percent: Math.min(100, Math.max(0, Math.round(progress.percent))),
      releaseNotes: latestReleaseNotes,
    })
  })

  autoUpdater.on('update-downloaded', (info: UpdateInfo) => {
    sendStatus({
      state: 'downloaded',
      version: info.version ?? latestAvailableVersion,
      releaseNotes: formatReleaseNotes(info.releaseNotes) ?? latestReleaseNotes,
    })
  })

  autoUpdater.on('error', (error: Error) => {
    // Em redes locais (LAN) sem internet, a falha silenciosa evita pop-ups intrusivos.
    if (silentCheckInFlight) return

    sendStatus({
      state: 'error',
      version: latestAvailableVersion,
      message: error.message || 'Não foi possível verificar atualizações.',
      ...(isManualUpdateEnvironment() ? { manualUrl: MANUAL_RELEASE_URL } : {}),
    })
  })

  const initialTimer = setTimeout(() => {
    silentCheckInFlight = true
    void autoUpdater
      .checkForUpdates()
      .catch(() => null)
      .finally(() => {
        silentCheckInFlight = false
      })
  }, INITIAL_CHECK_DELAY_MS)

  initialTimer.unref?.()
}
