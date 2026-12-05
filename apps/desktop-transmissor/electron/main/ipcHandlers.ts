import type { StreamReport } from '@mirror/shared-types'
import { BrowserWindow, desktopCapturer, dialog, ipcMain, shell } from 'electron'
import fs from 'node:fs'
import path from 'node:path'
import {
  deleteLessonHistory,
  listLessonHistory,
  openHistoryFolder,
  saveLessonHistory,
} from './lessonHistory'
import { getScreenAccessStatus, requestScreenAccess, restartApp } from './macPermissions'
import { resolveWritableUploadsDir } from './uploadsDir'

export const registerIpcHandlers = (getServerPort?: () => number): void => {
  ipcMain.removeHandler('get-desktop-sources')
  ipcMain.removeHandler('get-network-info')
  ipcMain.removeHandler('set-content-protection')
  ipcMain.removeHandler('get-screen-access-status')
  ipcMain.removeHandler('request-screen-access')
  ipcMain.removeHandler('restart-app')
  ipcMain.removeHandler('get-server-port')
  ipcMain.removeHandler('files:pick')
  ipcMain.removeHandler('files:stat')
  ipcMain.removeHandler('window:minimize')
  ipcMain.removeHandler('uploads:open-folder')
  ipcMain.removeHandler('history:save')
  ipcMain.removeHandler('history:list')
  ipcMain.removeHandler('history:delete')
  ipcMain.removeHandler('history:open-folder')

  ipcMain.handle('get-desktop-sources', async () => {
    // No macOS, cada chamada a desktopCapturer.getSources() sem permissão faz o
    // sistema exibir de novo o alerta de Gravação de Tela. Como o renderer
    // atualiza a lista de fontes em intervalo, isso virava um alerta a cada
    // poucos segundos, impossível de dispensar. Só consultamos as fontes
    // quando a permissão já existe; o pedido acontece uma única vez, por ação
    // explícita do usuário, via 'request-screen-access'.
    if (getScreenAccessStatus() !== 'granted') return []

    try {
      const sources = await desktopCapturer.getSources({
        types: ['window', 'screen'],
        fetchWindowIcons: true,
      })

      return sources.map((source) => ({
        id: source.id,
        name: source.name,
        thumbnail: source.thumbnail.toDataURL(),
      }))
    } catch {
      return []
    }
  })

  ipcMain.handle('get-screen-access-status', () => getScreenAccessStatus())

  ipcMain.handle('request-screen-access', async (_event, openSettings?: boolean) => {
    return requestScreenAccess(Boolean(openSettings))
  })

  ipcMain.handle('restart-app', () => {
    restartApp()
  })

  ipcMain.handle('get-network-info', async () => {
    return {}
  })

  ipcMain.handle('get-server-port', () => {
    try {
      const port = getServerPort?.()
      return typeof port === 'number' && Number.isInteger(port) && port > 0 && port <= 65535
        ? port
        : 3000
    } catch {
      return 3000
    }
  })

  ipcMain.handle('set-content-protection', async (_event, enable: boolean) => {
    try {
      const windows = BrowserWindow.getAllWindows()
      for (const win of windows) {
        win.setContentProtection(Boolean(enable))
      }
      return true
    } catch {
      return false
    }
  })

  ipcMain.handle('files:pick', async () => {
    const focusedWindow = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    const options: Electron.OpenDialogOptions = {
      title: 'Selecionar arquivos para compartilhar',
      properties: ['openFile', 'multiSelections'],
    }
    const result = focusedWindow
      ? await dialog.showOpenDialog(focusedWindow, options)
      : await dialog.showOpenDialog(options)

    return result.canceled ? [] : result.filePaths
  })

  ipcMain.handle('files:stat', (_event, filePaths: unknown) => {
    if (!Array.isArray(filePaths)) return []

    const results: Array<{ filePath: string; name: string; size: number }> = []
    for (const filePath of filePaths) {
      if (typeof filePath !== 'string' || !filePath.trim()) continue
      try {
        const stats = fs.statSync(filePath)
        if (!stats.isFile()) continue
        results.push({
          filePath,
          name: path.basename(filePath),
          size: stats.size,
        })
      } catch {
        // Ignora caminhos inexistentes ou sem permissão de leitura
      }
    }
    return results
  })

  ipcMain.handle('window:minimize', () => {
    const targetWindow = BrowserWindow.getFocusedWindow() ?? BrowserWindow.getAllWindows()[0]
    if (targetWindow && !targetWindow.isDestroyed()) {
      targetWindow.minimize()
    }
  })

  ipcMain.handle('uploads:open-folder', () => {
    const dir = resolveWritableUploadsDir()
    return shell.openPath(dir)
  })

  ipcMain.handle('history:save', (_event, report: StreamReport, title?: string) => {
    if (!report || typeof report !== 'object') {
      throw new Error('Relatório inválido para salvar no histórico.')
    }
    return saveLessonHistory(report, title)
  })

  ipcMain.handle('history:list', () => {
    return listLessonHistory()
  })

  ipcMain.handle('history:delete', (_event, id: string) => {
    return deleteLessonHistory(id)
  })

  ipcMain.handle('history:open-folder', () => {
    return openHistoryFolder()
  })

}
