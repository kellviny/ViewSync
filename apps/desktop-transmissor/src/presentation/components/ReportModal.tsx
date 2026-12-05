import { Award, Clock, Download, TrendingUp, Users } from 'lucide-react'
import { useState } from 'react'
import { ModalDialog } from './ModalDialog'

export type StreamReport = {
  durationMs: number
  averageTimeMs: number
  minViewer: { enrollment: string; name: string; totalTimeMs: number } | null
  maxViewer: { enrollment: string; name: string; totalTimeMs: number } | null
  viewers: { enrollment: string; name: string; totalTimeMs: number }[]
}

const formatMs = (ms: number) => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

export const ReportModal = ({
  report,
  onClose,
}: {
  report: StreamReport | null
  onClose: () => void
}) => {
  const [filename, setFilename] = useState('Relatorio_Aula')

  const handleDownload = () => {
    if (!report) return
    const safeName = filename.trim() || 'Relatorio_Aula'
    const text = `
RELATÓRIO DE TRANSMISSÃO - VIEWSYNC
===================================
Duração Total: ${formatMs(report.durationMs)}
Tempo Médio Assistido: ${formatMs(report.averageTimeMs)}
Total de Alunos Únicos: ${report.viewers.length}

DESTAQUES:
- Maior tempo: ${report.maxViewer ? `${report.maxViewer.name} (${formatMs(report.maxViewer.totalTimeMs)})` : 'Nenhum'}
- Menor tempo: ${report.minViewer ? `${report.minViewer.name} (${formatMs(report.minViewer.totalTimeMs)})` : 'Nenhum'}

LISTA COMPLETA DE PRESENÇA:
${report.viewers.map((v) => `${v.enrollment} - ${v.name}: ${formatMs(v.totalTimeMs)}`).join('\n')}
    `.trim()

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${safeName}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <ModalDialog
      open={Boolean(report)}
      onClose={onClose}
      title="Resumo da apresentação"
      subtitle="Estatísticas consolidadas de participação e presença"
      icon={<Award className="w-4 h-4" />}
      maxWidthClass="max-w-lg"
    >
      {report && (
        <div className="space-y-5">
          <div className="grid grid-cols-3 gap-3">
            <div className="rounded-2xl p-3.5 bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/45 flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
                <Clock aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                Duração
              </span>
              <span className="text-base font-semibold font-mono text-[var(--m3-on-surface)]">
                {formatMs(report.durationMs)}
              </span>
            </div>

            <div className="rounded-2xl p-3.5 bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/45 flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
                <TrendingUp aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-live)]" />
                Média ativa
              </span>
              <span className="text-base font-semibold font-mono text-[var(--m3-on-surface)]">
                {formatMs(report.averageTimeMs)}
              </span>
            </div>

            <div className="rounded-2xl p-3.5 bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/45 flex flex-col gap-1">
              <span className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
                <Users aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
                Participantes
              </span>
              <span className="text-base font-semibold font-mono text-[var(--m3-on-surface)]">
                {report.viewers.length}
              </span>
            </div>
          </div>

          {(report.maxViewer || report.minViewer) && (
            <div className="rounded-2xl p-3.5 bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/45 space-y-2 text-xs">
              {report.maxViewer && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--m3-on-surface-variant)]">Maior permanência:</span>
                  <span className="font-medium text-[var(--m3-on-surface)] truncate">
                    {report.maxViewer.name} ({formatMs(report.maxViewer.totalTimeMs)})
                  </span>
                </div>
              )}
              {report.minViewer && (
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[var(--m3-on-surface-variant)]">Menor permanência:</span>
                  <span className="font-medium text-[var(--m3-on-surface)] truncate">
                    {report.minViewer.name} ({formatMs(report.minViewer.totalTimeMs)})
                  </span>
                </div>
              )}
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="report-filename-input"
              className="block text-xs font-medium text-[var(--m3-on-surface-variant)]"
            >
              Nome do arquivo para salvar
            </label>
            <input
              id="report-filename-input"
              type="text"
              className="m3-input"
              value={filename}
              onChange={(e) => setFilename(e.target.value)}
              placeholder="Ex: Aula_01_Algoritmos"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="m3-interactive h-10 px-4 rounded-full text-xs font-medium text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-highest)] hover:text-[var(--m3-on-surface)] cursor-pointer"
            >
              Fechar
            </button>

            <button
              type="button"
              onClick={handleDownload}
              className="m3-btn-filled h-10 px-5 text-xs"
            >
              <Download aria-hidden="true" className="w-4 h-4" />
              Baixar relatório (.txt)
            </button>
          </div>
        </div>
      )}
    </ModalDialog>
  )
}
