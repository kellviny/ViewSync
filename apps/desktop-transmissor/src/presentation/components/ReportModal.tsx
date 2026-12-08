import {
  Activity,
  BookmarkCheck,
  Check,
  Clock,
  FileSpreadsheet,
  FileText,
  Save,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import type { StreamReport } from '../../domain/models/RoomState'
import {
  computeReportAttentionRate,
  downloadReportCsv,
  downloadReportTxt,
  formatDuration,
} from '../utils/reportExport'

export type { StreamReport }

export const ReportModal = ({
  report,
  onClose,
}: {
  report: StreamReport
  onClose: () => void
}) => {
  const [title, setTitle] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const [isSaved, setIsSaved] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  useEffect(() => {
    setTitle('')
    setIsSaving(false)
    setIsSaved(false)
    setSaveError(null)
  }, [report])

  const attentionRate = computeReportAttentionRate(report)
  const totalParticipants = report.totalUniqueCount ?? report.viewers.length
  const exportTitle = title.trim() || 'Relatorio_Sessao'

  const handleSaveHistory = async () => {
    if (isSaving || isSaved) return

    const saveFn = (window as any).mirrorAPI?.saveLessonHistory
    if (typeof saveFn !== 'function') {
      setSaveError('Histórico local disponível apenas no app desktop.')
      return
    }

    setIsSaving(true)
    setSaveError(null)
    try {
      const result = await saveFn(report, title.trim())
      if (result && typeof result === 'object' && result.ok === false) {
        setSaveError(result.error || 'Não foi possível salvar no histórico.')
        return
      }
      setIsSaved(true)
    } catch {
      setSaveError('Não foi possível salvar no histórico.')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <aside
      role="dialog"
      aria-label="Resumo da sessão"
      className="fixed bottom-10 right-4 z-50 w-[340px] max-w-[calc(100vw-2rem)] bg-m3-surface border border-m3-outline-variant/55 rounded-2xl p-4 shadow-2xl animate-fade-up select-none space-y-3 text-m3-on-surface"
    >
      {/* Cabeçalho compacto com botão X discreto */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 bg-m3-secondary-container text-m3-on-secondary-container">
            <Trophy className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-m3-on-surface truncate">
              Resumo da sessão
            </h3>
            <p className="text-[10px] truncate text-m3-on-surface-variant">
              Transmissão encerrada
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar resumo da sessão"
          title="Fechar"
          className="p-1 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant hover:text-m3-on-surface transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Resumo compacto 2x2: duração, participantes, tempo médio, atenção */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl px-2.5 py-2 bg-m3-container border border-m3-outline-variant/40">
          <span className="flex items-center gap-1 text-[10px] text-m3-on-surface-variant">
            <Clock className="w-3 h-3 text-m3-primary" />
            Duração
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-m3-on-surface truncate">
            {formatDuration(report.durationMs)}
          </span>
        </div>

        <div className="rounded-xl px-2.5 py-2 bg-m3-container border border-m3-outline-variant/40">
          <span className="flex items-center gap-1 text-[10px] text-m3-on-surface-variant">
            <Users className="w-3 h-3 text-m3-tertiary" />
            Participantes
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-m3-on-surface">
            {totalParticipants}
          </span>
        </div>

        <div className="rounded-xl px-2.5 py-2 bg-m3-container border border-m3-outline-variant/40">
          <span className="block text-[10px] truncate text-m3-on-surface-variant">
            Tempo médio
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-m3-on-surface truncate">
            {formatDuration(report.averageTimeMs)}
          </span>
        </div>

        <div className="rounded-xl px-2.5 py-2 bg-m3-container border border-m3-outline-variant/40">
          <span className="flex items-center gap-1 text-[10px] text-m3-on-surface-variant">
            <Activity className="w-3 h-3 text-m3-primary" />
            Atenção
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-m3-on-surface">
            {attentionRate}%
          </span>
        </div>
      </div>

      {/* Pergunta de salvamento + título opcional */}
      <div className="rounded-xl p-2.5 space-y-2 bg-m3-container border border-m3-outline-variant/40">
        <p className="text-[11px] font-medium text-m3-on-surface">
          Deseja salvar o histórico desta sessão?
        </p>

        <input
          type="text"
          aria-label="Título da sessão (opcional)"
          className="vs-input text-xs py-1.5 px-3"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Título da sessão (opcional)"
        />

        <button
          type="button"
          disabled={isSaving || isSaved}
          onClick={handleSaveHistory}
          className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold m3-state-layer m3-shape-morph cursor-pointer active:scale-95 disabled:cursor-default ${
            isSaved
              ? 'bg-m3-tertiary-container text-m3-on-tertiary-container'
              : 'bg-m3-primary text-m3-on-primary'
          }`}
        >
          {isSaved ? (
            <>
              <Check className="w-3.5 h-3.5" />
              <span>Salvo no Histórico</span>
            </>
          ) : isSaving ? (
            <>
              <BookmarkCheck className="w-3.5 h-3.5 animate-pulse" />
              <span>Salvando...</span>
            </>
          ) : (
            <>
              <Save className="w-3.5 h-3.5" />
              <span>Salvar no Histórico</span>
            </>
          )}
        </button>

        {saveError && (
          <p className="text-[11px] text-center text-m3-error">
            {saveError}
          </p>
        )}
      </div>

      {/* Botões de exportação .CSV (Excel) e .TXT */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => downloadReportCsv(report, exportTitle)}
          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold bg-m3-container hover:bg-m3-container-high border border-m3-outline-variant/45 text-m3-on-surface m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-m3-tertiary" />
          <span>.CSV (Excel)</span>
        </button>

        <button
          type="button"
          onClick={() => downloadReportTxt(report, exportTitle)}
          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold bg-m3-container hover:bg-m3-container-high border border-m3-outline-variant/45 text-m3-on-surface m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
        >
          <FileText className="w-3.5 h-3.5 shrink-0 text-m3-primary" />
          <span>.TXT</span>
        </button>
      </div>
    </aside>
  )
}
