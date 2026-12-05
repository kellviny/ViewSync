import { app, shell } from 'electron'
import { randomBytes } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import type { LessonHistoryEntry, StreamReport, StreamReportViewer } from '@mirror/shared-types'

const SAFE_HISTORY_ID_PATTERN = /^[a-zA-Z0-9_-]+$/

const CSV_HEADERS = [
  'Ranking',
  'Nome',
  'Matrícula',
  '1ª Entrada',
  'Última Saída',
  'Tempo Assistido',
  'Presença %',
  'Saídas da Tela',
  'Tempo Ausente',
  'Reconexões',
  'Interações',
].join(';')

const getCandidateHistoryDirs = (): string[] => {
  const dirs: string[] = []

  try {
    dirs.push(path.join(app.getPath('documents'), 'ViewSync', 'Historico'))
  } catch {
    // Pasta Documentos pode estar indisponível em ambientes restritos
  }

  try {
    const fallbackDir = path.join(app.getPath('userData'), 'Historico')
    if (!dirs.includes(fallbackDir)) {
      dirs.push(fallbackDir)
    }
  } catch {
    // Ignora falha ao resolver userData
  }

  return dirs
}

const ensureWritableDir = (dir: string): boolean => {
  try {
    fs.mkdirSync(dir, { recursive: true })
    fs.accessSync(dir, fs.constants.R_OK | fs.constants.W_OK)
    return true
  } catch {
    return false
  }
}

const resolveWritableHistoryDir = (): string => {
  const candidates = getCandidateHistoryDirs()
  for (const dir of candidates) {
    if (ensureWritableDir(dir)) {
      return dir
    }
  }
  throw new Error('Não foi possível criar o diretório local de histórico de aulas.')
}

const formatTimestamp = (timestamp: number): string =>
  new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
    .format(new Date(timestamp))
    .replace(',', '')

const formatDefaultTitle = (timestamp: number): string => {
  const formatted = new Intl.DateTimeFormat('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
    .format(new Date(timestamp))
    .replace(',', '')
  return `Aula — ${formatted}`
}

const formatDuration = (ms: number): string => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60
  return [hours, minutes, seconds].map((unit) => String(unit).padStart(2, '0')).join(':')
}

const escapeCsvCell = (value: string | number): string => {
  let str = String(value)
  if (/^[=+\-@\t\r]/.test(str)) {
    str = `'${str}`
  }
  if (/[;"\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

const sortViewersByRanking = (viewers: StreamReportViewer[]): StreamReportViewer[] =>
  [...viewers].sort((a, b) => {
    const timeDiff = b.totalTimeMs - a.totalTimeMs
    if (timeDiff !== 0) return timeDiff

    const pctDiff = b.watchPercentage - a.watchPercentage
    if (pctDiff !== 0) return pctDiff

    return a.name.localeCompare(b.name, 'pt-BR')
  })

const buildLessonCsv = (entry: LessonHistoryEntry): string => {
  const rankedViewers = sortViewersByRanking(entry.viewers)
  const rows = rankedViewers.map((viewer, index) => {
    const firstJoined = Number.isFinite(viewer.firstJoinedAt)
      ? formatTimestamp(viewer.firstJoinedAt)
      : '-'
    const lastLeft =
      viewer.lastLeftAt !== null && viewer.lastLeftAt !== undefined && Number.isFinite(viewer.lastLeftAt)
        ? formatTimestamp(viewer.lastLeftAt)
        : 'Até o fim'

    return [
      index + 1,
      viewer.name,
      viewer.enrollment,
      firstJoined,
      lastLeft,
      formatDuration(viewer.totalTimeMs),
      `${viewer.watchPercentage}%`,
      viewer.focusLossCount,
      formatDuration(viewer.awayTimeMs),
      viewer.reconnectCount,
      viewer.interactionsCount,
    ]
      .map(escapeCsvCell)
      .join(';')
  })

  return `\uFEFF${[CSV_HEADERS, ...rows].join('\r\n')}\r\n`
}

const writeHistoryFiles = (dir: string, entry: LessonHistoryEntry, csvContent: string): void => {
  const jsonPath = path.join(dir, `${entry.id}.json`)
  const csvPath = path.join(dir, `${entry.id}.csv`)

  try {
    fs.writeFileSync(jsonPath, JSON.stringify(entry, null, 2), 'utf8')
    fs.writeFileSync(csvPath, csvContent, 'utf8')
  } catch (err) {
    // Evita deixar arquivos órfãos parciais caso o disco/permissão falhe no meio da gravação
    try {
      if (fs.existsSync(jsonPath)) fs.unlinkSync(jsonPath)
    } catch {
      /* noop */
    }
    try {
      if (fs.existsSync(csvPath)) fs.unlinkSync(csvPath)
    } catch {
      /* noop */
    }
    throw err
  }
}

const isValidLessonHistoryEntry = (raw: unknown): raw is LessonHistoryEntry => {
  if (!raw || typeof raw !== 'object') return false
  const entry = raw as Record<string, unknown>
  return (
    typeof entry.id === 'string' &&
    SAFE_HISTORY_ID_PATTERN.test(entry.id) &&
    typeof entry.title === 'string' &&
    typeof entry.startedAt === 'number' &&
    typeof entry.endedAt === 'number' &&
    typeof entry.durationMs === 'number' &&
    Array.isArray(entry.viewers)
  )
}

/**
 * Salva o relatório consolidado da aula em JSON e CSV (UTF-8 BOM, separador ';').
 */
export const saveLessonHistory = (
  report: StreamReport,
  customTitle?: string
): LessonHistoryEntry => {
  const safeEndedAt = Number.isFinite(report.endedAt) ? Math.floor(report.endedAt) : Date.now()
  const safeStartedAt = Number.isFinite(report.startedAt)
    ? Math.floor(report.startedAt)
    : safeEndedAt
  const id = `aula-${safeEndedAt}-${randomBytes(4).toString('hex')}`
  const trimmedTitle = typeof customTitle === 'string' ? customTitle.trim() : ''
  const title = trimmedTitle || formatDefaultTitle(safeStartedAt)
  const viewers = sortViewersByRanking(Array.isArray(report.viewers) ? report.viewers : [])

  const entry: LessonHistoryEntry = {
    id,
    title,
    startedAt: safeStartedAt,
    endedAt: safeEndedAt,
    durationMs: report.durationMs,
    averageTimeMs: report.averageTimeMs,
    attentionRate: report.attentionRate,
    totalUniqueCount: report.totalUniqueCount,
    roomMode: report.roomMode,
    minViewer: report.minViewer,
    maxViewer: report.maxViewer,
    viewers,
  }

  const csvContent = buildLessonCsv(entry)
  const candidates = getCandidateHistoryDirs()
  let lastError: unknown = null

  for (const dir of candidates) {
    if (!ensureWritableDir(dir)) continue
    try {
      writeHistoryFiles(dir, entry, csvContent)
      return entry
    } catch (err) {
      lastError = err
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error('Não foi possível salvar o histórico da aula.')
}

/**
 * Lista todas as aulas salvas em JSON, ordenadas da mais recente para a mais antiga.
 */
export const listLessonHistory = (): LessonHistoryEntry[] => {
  const entriesById = new Map<string, LessonHistoryEntry>()

  for (const dir of getCandidateHistoryDirs()) {
    if (!fs.existsSync(dir)) continue

    let files: string[] = []
    try {
      files = fs.readdirSync(dir)
    } catch {
      continue
    }

    for (const fileName of files) {
      if (!fileName.endsWith('.json')) continue
      const filePath = path.join(dir, fileName)
      try {
        const raw = fs.readFileSync(filePath, 'utf8')
        const parsed: unknown = JSON.parse(raw)
        if (isValidLessonHistoryEntry(parsed) && !entriesById.has(parsed.id)) {
          entriesById.set(parsed.id, parsed)
        }
      } catch {
        // Ignora arquivos corrompidos ou inválidos no diretório
      }
    }
  }

  return Array.from(entriesById.values()).sort((a, b) => b.endedAt - a.endedAt)
}

/**
 * Remove os arquivos .json e .csv de uma aula salva, validando o ID contra path traversal.
 */
export const deleteLessonHistory = (id: string): boolean => {
  if (typeof id !== 'string' || !SAFE_HISTORY_ID_PATTERN.test(id)) {
    return false
  }

  let deletedAny = false
  for (const dir of getCandidateHistoryDirs()) {
    if (!fs.existsSync(dir)) continue

    for (const ext of ['json', 'csv'] as const) {
      const targetPath = path.join(dir, `${id}.${ext}`)
      if (!fs.existsSync(targetPath)) continue

      try {
        fs.unlinkSync(targetPath)
        deletedAny = true
      } catch {
        // Ignora falha individual ao excluir arquivo
      }
    }
  }

  return deletedAny
}

/**
 * Garante a existência da pasta de histórico e a abre no gerenciador de arquivos do sistema.
 */
export const openHistoryFolder = async (): Promise<string> => {
  const dir = resolveWritableHistoryDir()
  return shell.openPath(dir)
}
