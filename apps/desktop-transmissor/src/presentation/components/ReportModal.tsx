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
      className="fixed bottom-10 right-4 z-50 w-[340px] max-w-[calc(100vw-2rem)] bg-[#1e1f22] border border-white/10 rounded-2xl p-4 shadow-2xl animate-fade-up select-none space-y-3 text-[#e3e3e3]"
    >
      {/* Cabeçalho compacto com botão X discreto */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <div className="w-7 h-7 rounded-xl flex items-center justify-center shrink-0 bg-[#004a77] text-[#c2e7ff]">
            <Trophy className="w-3.5 h-3.5" />
          </div>
          <div className="min-w-0">
            <h3 className="text-xs font-semibold text-[#e3e3e3] truncate">
              Resumo da sessão
            </h3>
            <p className="text-[10px] truncate text-[#9aa0a6]">
              Transmissão encerrada
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          aria-label="Fechar resumo da sessão"
          title="Fechar"
          className="p-1 rounded-full hover:bg-[#28292c] text-[#9aa0a6] hover:text-[#e3e3e3] transition-colors cursor-pointer shrink-0"
        >
          <X className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Resumo compacto 2x2: duração, participantes, tempo médio, atenção */}
      <div className="grid grid-cols-2 gap-2">
        <div className="rounded-xl px-2.5 py-2 bg-[#202124] border border-white/10">
          <span className="flex items-center gap-1 text-[10px] text-[#9aa0a6]">
            <Clock className="w-3 h-3 text-[#a8c7fa]" />
            Duração
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-[#e3e3e3] truncate">
            {formatDuration(report.durationMs)}
          </span>
        </div>

        <div className="rounded-xl px-2.5 py-2 bg-[#202124] border border-white/10">
          <span className="flex items-center gap-1 text-[10px] text-[#9aa0a6]">
            <Users className="w-3 h-3 text-[#46d378]" />
            Participantes
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-[#e3e3e3]">
            {totalParticipants}
          </span>
        </div>

        <div className="rounded-xl px-2.5 py-2 bg-[#202124] border border-white/10">
          <span className="block text-[10px] truncate text-[#9aa0a6]">
            Tempo médio
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-[#e3e3e3] truncate">
            {formatDuration(report.averageTimeMs)}
          </span>
        </div>

        <div className="rounded-xl px-2.5 py-2 bg-[#202124] border border-white/10">
          <span className="flex items-center gap-1 text-[10px] text-[#9aa0a6]">
            <Activity className="w-3 h-3 text-[#a8c7fa]" />
            Atenção
          </span>
          <span className="block mt-0.5 text-xs font-semibold font-mono text-[#e3e3e3]">
            {attentionRate}%
          </span>
        </div>
      </div>

      {/* Pergunta de salvamento + título opcional */}
      <div className="rounded-xl p-2.5 space-y-2 bg-[#202124] border border-white/10">
        <p className="text-[11px] font-medium text-[#e3e3e3]">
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
          className={`w-full flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold transition-m3 cursor-pointer active:scale-95 disabled:cursor-default ${
            isSaved
              ? 'bg-[#28292c] text-[#46d378]'
              : 'bg-[#a8c7fa] text-[#062e6f] hover:brightness-110'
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
          <p className="text-[11px] text-center text-[#f28b82]">
            {saveError}
          </p>
        )}
      </div>

      {/* Botões de exportação .CSV (Excel) e .TXT */}
      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={() => downloadReportCsv(report, exportTitle)}
          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold bg-[#28292c] hover:bg-[#35363a] border border-white/10 text-[#e3e3e3] transition-m3 cursor-pointer active:scale-95"
        >
          <FileSpreadsheet className="w-3.5 h-3.5 shrink-0 text-[#46d378]" />
          <span>.CSV (Excel)</span>
        </button>

        <button
          type="button"
          onClick={() => downloadReportTxt(report, exportTitle)}
          className="flex items-center justify-center gap-1.5 py-2 px-3 rounded-full text-xs font-semibold bg-[#28292c] hover:bg-[#35363a] border border-white/10 text-[#e3e3e3] transition-m3 cursor-pointer active:scale-95"
        >
          <FileText className="w-3.5 h-3.5 shrink-0 text-[#a8c7fa]" />
          <span>.TXT</span>
        </button>
      </div>
    </aside>
  )
}
