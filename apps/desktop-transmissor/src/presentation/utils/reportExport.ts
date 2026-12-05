import type { StreamReport, StreamReportViewer } from '../../domain/models/RoomState'

/** Formata uma duração em milissegundos para exibição legível (ex: 1h 12m 30s). */
export const formatDuration = (ms?: number | null): string => {
  if (ms == null || !Number.isFinite(ms) || ms <= 0) return '0s'

  const totalSeconds = Math.floor(ms / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

/** Formata apenas a hora (HH:mm:ss) de um timestamp Unix em ms. */
export const formatTimeOnly = (timestamp?: number | null): string => {
  if (timestamp == null || !Number.isFinite(timestamp)) return '—'
  return new Date(timestamp).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

/** Formata data e hora (DD/MM/AAAA HH:mm) de um timestamp Unix em ms. */
export const formatDateTime = (timestamp?: number | null): string => {
  if (timestamp == null || !Number.isFinite(timestamp)) return '—'
  return new Date(timestamp).toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  })
}

/** Formata a última saída do participante, indicando quando permaneceu até o encerramento. */
export const formatLastLeftAt = (
  lastLeftAt?: number | null,
  hasJoined?: boolean
): string => {
  if (lastLeftAt != null && Number.isFinite(lastLeftAt)) {
    return formatTimeOnly(lastLeftAt)
  }
  return hasJoined ? 'Até o fim' : '—'
}

export const clampPercentage = (value: number): number => {
  if (!Number.isFinite(value)) return 0
  return Math.round(Math.min(100, Math.max(0, value)))
}

/** Retorna a porcentagem de tempo assistido de um participante no relatório. */
export const getReportViewerWatchPercentage = (
  viewer: StreamReportViewer,
  durationMs: number
): number => {
  if (typeof viewer.watchPercentage === 'number' && Number.isFinite(viewer.watchPercentage)) {
    return clampPercentage(viewer.watchPercentage)
  }
  if (durationMs > 0) {
    return clampPercentage((viewer.totalTimeMs / durationMs) * 100)
  }
  return 0
}

/** Calcula ou lê a taxa de atenção média da sessão (%). */
export const computeReportAttentionRate = (report: StreamReport): number => {
  if (typeof report.attentionRate === 'number' && Number.isFinite(report.attentionRate)) {
    return clampPercentage(report.attentionRate)
  }
  if (report.viewers.length > 0 && report.durationMs > 0) {
    return clampPercentage((report.averageTimeMs / report.durationMs) * 100)
  }
  return 0
}

/** Ordena participantes do relatório do que mais assistiu para o que menos assistiu. */
export const sortReportViewersByRanking = (
  viewers: StreamReportViewer[],
  durationMs: number
): StreamReportViewer[] => {
  return [...viewers].sort((a, b) => {
    const timeDiff = (b.totalTimeMs ?? 0) - (a.totalTimeMs ?? 0)
    if (timeDiff !== 0) return timeDiff

    const pctDiff =
      getReportViewerWatchPercentage(b, durationMs) -
      getReportViewerWatchPercentage(a, durationMs)
    if (pctDiff !== 0) return pctDiff

    return a.name.localeCompare(b.name, 'pt-BR')
  })
}

const escapeCsvCell = (raw: string | number): string => {
  const value = String(raw)
  if (/[;"\r\n]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`
  }
  return value
}

export const sanitizeExportFilename = (
  rawName?: string | null,
  fallback = 'Relatorio_Sessao'
): string => {
  const cleaned = (rawName ?? '')
    .trim()
    .replace(/[\\/:*?"<>|]+/g, '_')
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '')
  return cleaned || fallback
}

/** Gera conteúdo CSV compatível com Excel (UTF-8 BOM + separador ';'). */
export const buildReportCsv = (report: StreamReport): string => {
  const rankedViewers = sortReportViewersByRanking(report.viewers, report.durationMs)

  const headers = [
    'Posição',
    'Matrícula',
    'Nome',
    'Tempo Assistido',
    '% Assistido',
    '1ª Entrada',
    'Última Saída',
    'Saídas da Tela',
    'Tempo Ausente',
    'Reconexões',
    'Interações',
  ]

  const rows = rankedViewers.map((viewer, index) => {
    const watchPct = getReportViewerWatchPercentage(viewer, report.durationMs)
    const hasJoined = viewer.firstJoinedAt != null

    return [
      `#${index + 1}`,
      viewer.enrollment,
      viewer.name,
      formatDuration(viewer.totalTimeMs),
      `${watchPct}%`,
      formatTimeOnly(viewer.firstJoinedAt),
      formatLastLeftAt(viewer.lastLeftAt, hasJoined),
      viewer.focusLossCount ?? 0,
      formatDuration(viewer.awayTimeMs ?? 0),
      viewer.reconnectCount ?? 0,
      viewer.interactionsCount ?? 0,
    ]
  })

  const lines = [headers, ...rows].map((row) => row.map(escapeCsvCell).join(';'))
  return `\uFEFF${lines.join('\r\n')}`
}

/** Gera relatório em texto formatado (.txt) com resumo e ranking completo. */
export const buildReportTxt = (report: StreamReport, title?: string | null): string => {
  const rankedViewers = sortReportViewersByRanking(report.viewers, report.durationMs)
  const attentionRate = computeReportAttentionRate(report)
  const uniqueCount = report.totalUniqueCount ?? rankedViewers.length
  const displayTitle = title?.trim() || 'RELATÓRIO DE TRANSMISSÃO - VIEWSYNC'

  const topViewer = rankedViewers[0] ?? report.maxViewer
  const bottomViewer =
    rankedViewers.length > 0 ? rankedViewers[rankedViewers.length - 1] : report.minViewer

  const summaryLines = [
    displayTitle.toUpperCase(),
    '='.repeat(Math.max(35, Math.min(72, displayTitle.length))),
    ...(report.startedAt ? [`Início: ${formatDateTime(report.startedAt)}`] : []),
    ...(report.endedAt ? [`Término: ${formatDateTime(report.endedAt)}`] : []),
    ...(report.roomMode
      ? [`Modo da Sala: ${report.roomMode === 'institutional' ? 'Institucional' : 'Normal'}`]
      : []),
    `Duração Total: ${formatDuration(report.durationMs)}`,
    `Tempo Médio Assistido: ${formatDuration(report.averageTimeMs)}`,
    `Taxa de Atenção Média: ${attentionRate}%`,
    `Total de Participantes Únicos: ${uniqueCount}`,
    '',
    'DESTAQUES:',
    `- Maior tempo: ${
      topViewer
        ? `${topViewer.name} (${formatDuration(topViewer.totalTimeMs)} • ${getReportViewerWatchPercentage(topViewer, report.durationMs)}%)`
        : 'Nenhum'
    }`,
    `- Menor tempo: ${
      bottomViewer
        ? `${bottomViewer.name} (${formatDuration(bottomViewer.totalTimeMs)} • ${getReportViewerWatchPercentage(bottomViewer, report.durationMs)}%)`
        : 'Nenhum'
    }`,
    '',
    'RANKING COMPLETO DE PRESENÇA E MÉTRICAS:',
  ]

  if (rankedViewers.length === 0) {
    summaryLines.push('Nenhum participante registrado nesta sessão.')
  } else {
    rankedViewers.forEach((viewer, index) => {
      const watchPct = getReportViewerWatchPercentage(viewer, report.durationMs)
      const hasJoined = viewer.firstJoinedAt != null
      const focusLosses = viewer.focusLossCount ?? 0
      const awayText = formatDuration(viewer.awayTimeMs ?? 0)
      const reconnects = viewer.reconnectCount ?? 0
      const interactions = viewer.interactionsCount ?? 0

      summaryLines.push(
        `#${index + 1} | ${viewer.enrollment} - ${viewer.name}`,
        `   Assistido: ${formatDuration(viewer.totalTimeMs)} (${watchPct}%) | 1ª Entrada: ${formatTimeOnly(viewer.firstJoinedAt)} | Última Saída: ${formatLastLeftAt(viewer.lastLeftAt, hasJoined)}`,
        `   Saídas da tela: ${focusLosses} (${awayText} ausente) | Reconexões: ${reconnects} | Interações: ${interactions}`
      )
    })
  }

  return summaryLines.join('\r\n')
}

const triggerBlobDownload = (content: string, mimeType: string, filename: string): void => {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/** Baixa o relatório completo da sessão em formato .CSV compatível com Excel. */
export const downloadReportCsv = (report: StreamReport, titleOrFilename?: string | null): void => {
  const safeName = sanitizeExportFilename(titleOrFilename)
  const csv = buildReportCsv(report)
  triggerBlobDownload(csv, 'text/csv;charset=utf-8;', `${safeName}.csv`)
}

/** Baixa o relatório completo da sessão em formato .TXT formatado. */
export const downloadReportTxt = (report: StreamReport, titleOrFilename?: string | null): void => {
  const safeName = sanitizeExportFilename(titleOrFilename)
  const txt = buildReportTxt(report, titleOrFilename)
  triggerBlobDownload(txt, 'text/plain;charset=utf-8', `${safeName}.txt`)
}
