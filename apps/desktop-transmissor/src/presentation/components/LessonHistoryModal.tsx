import {
  Activity,
  Clock,
  FileSpreadsheet,
  FileText,
  FolderOpen,
  History,
  Search,
  Trash2,
  Trophy,
  Users,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import type { LessonHistoryEntry } from '../../domain/models/RoomState'
import {
  computeReportAttentionRate,
  downloadReportCsv,
  downloadReportTxt,
  formatDateTime,
  formatDuration,
  formatLastLeftAt,
  formatTimeOnly,
  getReportViewerWatchPercentage,
  sortReportViewersByRanking,
} from '../utils/reportExport'

interface LessonHistoryModalProps {
  onClose: () => void
}

export const LessonHistoryModal = ({ onClose }: LessonHistoryModalProps) => {
  const [entries, setEntries] = useState<LessonHistoryEntry[]>([])
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [studentFilter, setStudentFilter] = useState('')
  const [isLoading, setIsLoading] = useState(true)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)

  const loadHistory = useCallback(async () => {
    setIsLoading(true)
    setErrorMsg(null)
    try {
      const listFn = (window as any).mirrorAPI?.listLessonHistory
      if (typeof listFn !== 'function') {
        setEntries([])
        setSelectedId(null)
        setErrorMsg('Histórico de sessões disponível apenas no aplicativo desktop.')
        return
      }

      const raw = await listFn()
      const list = Array.isArray(raw) ? (raw as LessonHistoryEntry[]) : []
      const sorted = [...list].sort(
        (a, b) => (b.endedAt ?? b.startedAt ?? 0) - (a.endedAt ?? a.startedAt ?? 0)
      )

      setEntries(sorted)
      setSelectedId((prev) =>
        prev && sorted.some((entry) => entry.id === prev) ? prev : (sorted[0]?.id ?? null)
      )
    } catch {
      setErrorMsg('Não foi possível carregar o histórico de sessões.')
    } finally {
      setIsLoading(false)
    }
  }, [])

  useEffect(() => {
    void loadHistory()
  }, [loadHistory])

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose])

  useEffect(() => {
    setStudentFilter('')
  }, [selectedId])

  const selectedEntry = useMemo(
    () => entries.find((entry) => entry.id === selectedId) ?? null,
    [entries, selectedId]
  )

  const rankedViewers = useMemo(() => {
    if (!selectedEntry) return []
    return sortReportViewersByRanking(selectedEntry.viewers ?? [], selectedEntry.durationMs)
  }, [selectedEntry])

  const filteredViewers = useMemo(() => {
    const q = studentFilter.trim().toLowerCase()
    const mapped = rankedViewers.map((viewer, index) => ({
      viewer,
      rank: index + 1,
    }))
    if (!q) return mapped
    return mapped.filter(
      ({ viewer }) =>
        viewer.name.toLowerCase().includes(q) ||
        viewer.enrollment.toLowerCase().includes(q)
    )
  }, [rankedViewers, studentFilter])

  const handleOpenFolder = async () => {
    try {
      await (window as any).mirrorAPI?.openHistoryFolder?.()
    } catch {
      setErrorMsg('Não foi possível abrir a pasta do histórico.')
    }
  }

  const handleConfirmDelete = async (id: string) => {
    if (deletingId) return
    const deleteFn = (window as any).mirrorAPI?.deleteLessonHistory
    if (typeof deleteFn !== 'function') return

    setDeletingId(id)
    try {
      const res = await deleteFn(id)
      if (res && typeof res === 'object' && res.ok === false) {
        setErrorMsg(res.error || 'Erro ao excluir a sessão do histórico.')
        return
      }

      setEntries((prev) => {
        const next = prev.filter((entry) => entry.id !== id)
        if (selectedId === id) {
          setSelectedId(next[0]?.id ?? null)
        }
        return next
      })
      setConfirmDeleteId(null)
    } catch {
      setErrorMsg('Não foi possível excluir a sessão selecionada.')
    } finally {
      setDeletingId(null)
    }
  }

  const selectedAttention = selectedEntry ? computeReportAttentionRate(selectedEntry) : 0
  const selectedStudentsCount = selectedEntry
    ? (selectedEntry.totalUniqueCount ?? selectedEntry.viewers.length)
    : 0
  const selectedDisplayTitle =
    selectedEntry?.title?.trim() ||
    (selectedEntry ? `Sessão ${formatDateTime(selectedEntry.startedAt ?? selectedEntry.endedAt)}` : '')

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Histórico de Sessões"
      className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in"
    >
      <div className="bg-[#1a1a1e] w-full max-w-6xl h-[86vh] max-h-[780px] rounded-3xl overflow-hidden border border-white/10 shadow-2xl flex flex-col animate-scale-in">
        {/* Cabeçalho do Modal */}
        <div className="flex items-center justify-between gap-4 px-6 py-4 shrink-0 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[#004a77] text-[#c2e7ff]">
              <History className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-[#e3e3e3] truncate">
                Histórico de Sessões
              </h2>
              <p className="text-[11px] truncate text-[#9aa0a6]">
                {entries.length === 1
                  ? '1 sessão salva'
                  : `${entries.length} sessões salvas`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleOpenFolder}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#28292c] hover:bg-[#35363a] border border-white/10 text-[#e3e3e3] transition-m3 cursor-pointer active:scale-95"
            >
              <FolderOpen className="w-3.5 h-3.5 text-[#a8c7fa]" />
              <span>Abrir Pasta</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar histórico de sessões"
              className="p-2 rounded-full hover:bg-[#28292c] text-[#9aa0a6] hover:text-[#e3e3e3] transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {errorMsg && (
          <div className="px-6 py-2 flex items-center justify-between gap-3 text-xs shrink-0 bg-[#8c1d18] text-[#f9dedc]">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              aria-label="Dispensar aviso"
              className="p-1 rounded-full hover:bg-black/20 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Corpo em 2 colunas: Lista lateral + Detalhes da sessão */}
        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[310px_1fr]">
          {/* Coluna Esquerda: Lista de Sessões Salvas */}
          <aside
            aria-label="Lista de sessões salvas"
            className="min-h-0 overflow-y-auto p-3.5 space-y-2 border-b md:border-b-0 md:border-r border-white/10 bg-[#141417]"
          >
            {isLoading ? (
              <div className="space-y-2">
                {[1, 2, 3].map((item) => (
                  <div key={item} className="h-24 rounded-2xl shimmer" />
                ))}
              </div>
            ) : entries.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 py-10 gap-2.5">
                <History className="w-8 h-8 opacity-30 text-[#a8c7fa]" />
                <p className="text-xs font-semibold text-[#e3e3e3]/85">
                  Nenhuma sessão salva ainda
                </p>
                <p className="text-[11px] leading-relaxed text-[#9aa0a6]">
                  Ao encerrar uma transmissão, clique em &ldquo;Salvar no Histórico&rdquo; para
                  consultar métricas e rankings aqui.
                </p>
              </div>
            ) : (
              entries.map((entry) => {
                const isSelected = entry.id === selectedId
                const entryAttention = computeReportAttentionRate(entry)
                const entryStudents = entry.totalUniqueCount ?? entry.viewers.length
                const entryTitle = entry.title?.trim() || 'Sessão sem título'
                const isConfirming = confirmDeleteId === entry.id

                return (
                  <div
                    key={entry.id}
                    role="button"
                    tabIndex={0}
                    onClick={() => setSelectedId(entry.id)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' || e.key === ' ') {
                        e.preventDefault()
                        setSelectedId(entry.id)
                      }
                    }}
                    className={`rounded-2xl p-3.5 space-y-2.5 transition-m3 cursor-pointer text-left border ${
                      isSelected
                        ? 'bg-[#004a77] border-[#a8c7fa]'
                        : 'bg-[#202124] hover:bg-[#28292c] border-white/10'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <h3
                          className={`text-xs font-semibold truncate ${
                            isSelected ? 'text-[#c2e7ff]' : 'text-[#e3e3e3]'
                          }`}
                          title={entryTitle}
                        >
                          {entryTitle}
                        </h3>
                        <p
                          className={`text-[11px] mt-0.5 font-mono ${
                            isSelected ? 'text-[#c2e7ff]/80' : 'text-[#9aa0a6]'
                          }`}
                        >
                          {formatDateTime(entry.startedAt ?? entry.endedAt)}
                        </p>
                      </div>

                      {!isConfirming && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setConfirmDeleteId(entry.id)
                          }}
                          title="Excluir sessão do histórico"
                          aria-label={`Excluir ${entryTitle}`}
                          className={`p-1.5 rounded-full transition-colors cursor-pointer shrink-0 ${
                            isSelected
                              ? 'hover:bg-black/20 text-[#f9dedc]'
                              : 'hover:bg-[#35363a] text-[#f28b82]'
                          }`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5 text-[10px] font-mono">
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          isSelected
                            ? 'bg-[#1a1a1e] text-[#e3e3e3]'
                            : 'bg-[#28292c] text-[#9aa0a6]'
                        }`}
                      >
                        {formatDuration(entry.durationMs)}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full ${
                          isSelected
                            ? 'bg-[#1a1a1e] text-[#e3e3e3]'
                            : 'bg-[#28292c] text-[#9aa0a6]'
                        }`}
                      >
                        {entryStudents} participante(s)
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full font-semibold ${
                          isSelected
                            ? 'bg-[#1a1a1e] text-[#46d378]'
                            : 'bg-[#28292c] text-[#46d378]'
                        }`}
                      >
                        {entryAttention}% atenção
                      </span>
                    </div>

                    {/* Confirmação inline de exclusão */}
                    {isConfirming && (
                      <div
                        className="flex items-center justify-between gap-2 pt-2 border-t border-white/10"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <span className="text-[11px] font-medium text-[#f9dedc]">
                          Excluir sessão?
                        </span>
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            disabled={deletingId === entry.id}
                            onClick={() => void handleConfirmDelete(entry.id)}
                            className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-[#8c1d18] text-[#f9dedc] hover:bg-[#a52714] cursor-pointer transition-m3 disabled:opacity-50"
                          >
                            {deletingId === entry.id ? 'Excluindo...' : 'Confirmar'}
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            aria-label="Cancelar exclusão"
                            className="p-1 rounded-full hover:bg-[#35363a] text-[#9aa0a6] hover:text-[#e3e3e3] cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )
              })
            )}
          </aside>

          {/* Coluna Direita: Resumo + Ranking Completo da Sessão Selecionada */}
          <section
            aria-label="Detalhes da sessão selecionada"
            className="min-h-0 overflow-y-auto p-6 space-y-5"
          >
            {!selectedEntry ? (
              <div className="h-full flex flex-col items-center justify-center text-center gap-2 py-12">
                <Trophy className="w-9 h-9 opacity-25 text-[#a8c7fa]" />
                <p className="text-sm font-medium text-[#e3e3e3]/80">
                  Selecione uma sessão ao lado
                </p>
                <p className="text-xs text-[#9aa0a6]">
                  Visualize o resumo de métricas, o ranking completo de participantes e exporte para Excel
                  (.CSV) ou texto (.TXT).
                </p>
              </div>
            ) : (
              <>
                {/* Cabeçalho da Sessão + Botões de Exportação */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="text-lg font-bold text-[#e3e3e3] break-words">
                        {selectedDisplayTitle}
                      </h3>
                      {selectedEntry.roomMode && (
                        <span className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#004a77] text-[#c2e7ff]">
                          {selectedEntry.roomMode === 'institutional' ? 'Institucional' : 'Normal'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs font-mono text-[#9aa0a6]">
                      Início: {formatDateTime(selectedEntry.startedAt)}
                      {selectedEntry.endedAt != null &&
                        ` • Término: ${formatDateTime(selectedEntry.endedAt)}`}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => downloadReportCsv(selectedEntry, selectedDisplayTitle)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#28292c] hover:bg-[#35363a] border border-white/10 text-[#e3e3e3] transition-m3 cursor-pointer active:scale-95"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#46d378]" />
                      <span>Baixar .CSV (Excel)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => downloadReportTxt(selectedEntry, selectedDisplayTitle)}
                      className="flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-[#28292c] hover:bg-[#35363a] border border-white/10 text-[#e3e3e3] transition-m3 cursor-pointer active:scale-95"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#a8c7fa]" />
                      <span>Baixar .TXT</span>
                    </button>
                  </div>
                </div>

                {/* Cards de Resumo da Sessão */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                  <SummaryCard
                    icon={<Clock className="w-4 h-4" />}
                    label="Duração Total"
                    value={formatDuration(selectedEntry.durationMs)}
                    color="var(--vs-primary)"
                  />
                  <SummaryCard
                    icon={<Users className="w-4 h-4" />}
                    label="Participantes Únicos"
                    value={String(selectedStudentsCount)}
                    color="var(--vs-live)"
                  />
                  <SummaryCard
                    icon={<Trophy className="w-4 h-4" />}
                    label="Tempo Médio"
                    value={formatDuration(selectedEntry.averageTimeMs)}
                    color="var(--vs-primary)"
                  />
                  <SummaryCard
                    icon={<Activity className="w-4 h-4" />}
                    label="Atenção Média"
                    value={`${selectedAttention}%`}
                    color={
                      selectedAttention >= 75
                        ? 'var(--vs-live)'
                        : selectedAttention >= 40
                          ? 'var(--vs-hand)'
                          : 'var(--vs-danger)'
                    }
                  />
                </div>

                {/* Tabela / Ranking Completo */}
                <div
                  className="rounded-2xl overflow-hidden border border-white/10"
                  style={{ background: 'var(--vs-surface-container-low)' }}
                >
                  <div
                    className="px-4 py-3 flex flex-wrap items-center justify-between gap-3"
                    style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}
                  >
                    <div className="flex items-center gap-2">
                      <Trophy className="w-4 h-4" style={{ color: 'var(--vs-hand)' }} />
                      <h4 className="text-xs font-bold text-[#e3e3e3]">
                        Ranking de Participação (Mais assistiu → Menos assistiu)
                      </h4>
                    </div>

                    <div className="relative w-full sm:w-64">
                      <Search
                        className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                        style={{ color: 'var(--vs-text-secondary)' }}
                      />
                      <input
                        type="text"
                        value={studentFilter}
                        onChange={(e) => setStudentFilter(e.target.value)}
                        placeholder="Filtrar participante ou matrícula..."
                        aria-label="Filtrar participante no histórico"
                        className="vs-input pl-8 pr-7 py-1 text-xs"
                      />
                      {studentFilter && (
                        <button
                          type="button"
                          onClick={() => setStudentFilter('')}
                          aria-label="Limpar filtro de participante"
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-[#28292c] cursor-pointer text-[#9aa0a6]"
                        >
                          <X className="w-3 h-3" />
                        </button>
                      )}
                    </div>
                  </div>

                  {filteredViewers.length === 0 ? (
                    <div className="px-4 py-8 text-center text-xs text-[#9aa0a6]">
                      {rankedViewers.length === 0
                        ? 'Nenhum participante registrado nesta transmissão.'
                        : 'Nenhum participante encontrado para o filtro informado.'}
                    </div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="text-[11px] font-semibold bg-[#202124] text-[#9aa0a6] border-b border-white/10">
                            <th className="py-2.5 px-3">Pos.</th>
                            <th className="py-2.5 px-3">Participante</th>
                            <th className="py-2.5 px-3 min-w-[160px]">Assistido</th>
                            <th className="py-2.5 px-3">1ª Entrada</th>
                            <th className="py-2.5 px-3">Última Saída</th>
                            <th className="py-2.5 px-3">Saídas da Tela</th>
                            <th className="py-2.5 px-3 text-center">Reconexões</th>
                            <th className="py-2.5 px-3 text-center">Interações</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredViewers.map(({ viewer, rank }) => {
                            const pct = getReportViewerWatchPercentage(
                              viewer,
                              selectedEntry.durationMs
                            )
                            const barColor =
                              pct >= 75
                                ? 'var(--vs-live)'
                                : pct >= 40
                                  ? 'var(--vs-hand)'
                                  : 'var(--vs-danger)'
                            const hasJoined = viewer.firstJoinedAt != null

                            return (
                              <tr
                                key={`${viewer.enrollment}-${rank}`}
                                className="hover:bg-[#202124] transition-colors border-b border-white/10"
                              >
                                <td className="py-2.5 px-3 font-mono font-bold">
                                  <span
                                    className={`px-2 py-0.5 rounded-lg text-[11px] ${
                                      rank === 1
                                        ? 'bg-[#332b14] text-[#fdd663]'
                                        : 'bg-[#28292c] text-[#e3e3e3]'
                                    }`}
                                  >
                                    #{rank}
                                  </span>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="font-semibold text-[#e3e3e3]">{viewer.name}</div>
                                  <div
                                    className="text-[11px] font-mono"
                                    style={{ color: 'var(--vs-text-secondary)' }}
                                  >
                                    {viewer.enrollment}
                                  </div>
                                </td>
                                <td className="py-2.5 px-3">
                                  <div className="flex items-center justify-between gap-2 font-mono text-[11px] mb-1">
                                    <span className="text-[#e3e3e3]">
                                      {formatDuration(viewer.totalTimeMs)}
                                    </span>
                                    <span className="font-semibold" style={{ color: barColor }}>
                                      {pct}%
                                    </span>
                                  </div>
                                  <div
                                    className="h-1.5 w-full rounded-full overflow-hidden"
                                    style={{ background: 'rgba(255, 255, 255, 0.08)' }}
                                  >
                                    <div
                                      className="h-full rounded-full"
                                      style={{ width: `${pct}%`, background: barColor }}
                                    />
                                  </div>
                                </td>
                                <td
                                  className="py-2.5 px-3 font-mono text-[11px]"
                                  style={{ color: 'var(--vs-text-secondary)' }}
                                >
                                  {formatTimeOnly(viewer.firstJoinedAt)}
                                </td>
                                <td
                                  className="py-2.5 px-3 font-mono text-[11px]"
                                  style={{ color: 'var(--vs-text-secondary)' }}
                                >
                                  {formatLastLeftAt(viewer.lastLeftAt, hasJoined)}
                                </td>
                                <td className="py-2.5 px-3 font-mono text-[11px]">
                                  <span className="text-[#e3e3e3] font-semibold">
                                    {viewer.focusLossCount ?? 0}
                                  </span>
                                  {(viewer.awayTimeMs ?? 0) > 0 && (
                                    <span style={{ color: 'var(--vs-text-secondary)' }}>
                                      {' '}
                                      ({formatDuration(viewer.awayTimeMs)})
                                    </span>
                                  )}
                                </td>
                                <td className="py-2.5 px-3 text-center font-mono text-[#e3e3e3]">
                                  {viewer.reconnectCount ?? 0}
                                </td>
                                <td className="py-2.5 px-3 text-center font-mono text-[#e3e3e3]">
                                  {viewer.interactionsCount ?? 0}
                                </td>
                              </tr>
                            )
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              </>
            )}
          </section>
        </div>
      </div>
    </div>
  )
}

const SummaryCard = ({
  icon,
  label,
  value,
  color,
}: {
  icon: React.ReactNode
  label: string
  value: string
  color: string
}) => (
  <div
    className="rounded-2xl p-3.5 space-y-1.5"
    style={{
      background: 'var(--vs-surface-container)',
      border: '1px solid rgba(255, 255, 255, 0.08)',
    }}
  >
    <div
      className="flex items-center gap-1.5 text-[11px] font-medium"
      style={{ color: 'var(--vs-text-secondary)' }}
    >
      <span style={{ color }}>{icon}</span>
      <span>{label}</span>
    </div>
    <div className="text-lg font-bold font-mono leading-tight" style={{ color }}>
      {value}
    </div>
  </div>
)
