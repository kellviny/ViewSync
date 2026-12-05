import { Clock, Download, Trophy, Users, X } from 'lucide-react'
import { useState } from 'react'

export type StreamReport = {
  durationMs: number
  averageTimeMs: number
  minViewer: { enrollment: string; name: string; totalTimeMs: number } | null
  maxViewer: { enrollment: string; name: string; totalTimeMs: number } | null
  viewers: { enrollment: string; name: string; totalTimeMs: number }[]
}

const formatMs = (ms: number) => {
  const totalSeconds = Math.floor(ms / 1000)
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
  report: StreamReport
  onClose: () => void
}) => {
  const [filename, setFilename] = useState('Relatorio_Aula')

  const handleDownload = () => {
    const safeFilename = filename.trim() || 'Relatorio_Aula'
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
    link.download = `${safeFilename}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <aside
      role="dialog"
      aria-label="Resumo da aula"
      className="fixed bottom-10 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] glass-panel rounded-2xl p-4 shadow-2xl animate-fade-up select-none space-y-3"
      style={{
        borderColor: 'rgba(168, 199, 250, 0.25)',
        color: 'var(--vs-text-primary)',
      }}
    >
      {/* Cabeçalho compacto com botão X discreto */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div
            className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0"
            style={{
              background: 'rgba(168, 199, 250, 0.14)',
              color: 'var(--vs-primary)',
            }}
          >
            <Trophy className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-[#e3e3e3] truncate">
              Resumo da aula
            </h3>
            <p className="text-[10px] truncate" style={{ color: 'var(--vs-text-secondary)' }}>
              Transmissão encerrada
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar resumo da aula"
          title="Fechar"
          className="p-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer shrink-0"
          style={{ color: 'var(--vs-text-secondary)' }}
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Resumo compacto: duração + alunos + tempo médio */}
      <div className="grid grid-cols-3 gap-2">
        <div
          className="rounded-xl px-2.5 py-2"
          style={{
            background: 'var(--vs-surface-container)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <span
            className="flex items-center gap-1 text-[10px]"
            style={{ color: 'var(--vs-text-secondary)' }}
          >
            <Clock className="w-3 h-3" style={{ color: 'var(--vs-primary)' }} />
            Duração
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-[#e3e3e3] truncate">
            {formatMs(report.durationMs)}
          </span>
        </div>

        <div
          className="rounded-xl px-2.5 py-2"
          style={{
            background: 'var(--vs-surface-container)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <span
            className="flex items-center gap-1 text-[10px]"
            style={{ color: 'var(--vs-text-secondary)' }}
          >
            <Users className="w-3 h-3" style={{ color: 'var(--vs-live)' }} />
            Alunos
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-[#e3e3e3]">
            {report.viewers.length}
          </span>
        </div>

        <div
          className="rounded-xl px-2.5 py-2"
          style={{
            background: 'var(--vs-surface-container)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <span className="block text-[10px] truncate" style={{ color: 'var(--vs-text-secondary)' }}>
            Tempo médio
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-[#e3e3e3] truncate">
            {formatMs(report.averageTimeMs)}
          </span>
        </div>
      </div>

      {/* Nome do arquivo discreto */}
      <input
        type="text"
        aria-label="Nome do arquivo do relatório"
        className="vs-input text-xs py-1.5 px-3"
        value={filename}
        onChange={(e) => setFilename(e.target.value)}
        placeholder="Relatorio_Aula"
      />

      {/* Botão em pílula para baixar .txt */}
      <button
        type="button"
        onClick={handleDownload}
        className="w-full flex items-center justify-center gap-1.5 py-2 px-4 rounded-full text-xs font-semibold transition-m3 cursor-pointer hover:brightness-110 active:scale-95"
        style={{
          background: 'var(--vs-primary)',
          color: 'var(--vs-on-primary)',
        }}
      >
        <Download className="w-3.5 h-3.5" />
        <span>Baixar relatório (.txt)</span>
      </button>
    </aside>
  )
}
