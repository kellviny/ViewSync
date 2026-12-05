'use client'

import { useEffect, useMemo, useState } from 'react'
import { io } from 'socket.io-client'
import {
  CheckCircle2,
  Clock,
  Eye,
  GraduationCap,
  Radio,
  Search,
  ShieldAlert,
  ShieldCheck,
  Users,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react'

type AdminViewerEntry = {
  enrollment: string
  name: string
  isViewing?: boolean
  isOnline?: boolean
  totalTimeMs?: number
}

type AdminRoomState = {
  isStreaming?: boolean
  appMode?: 'normal' | 'institutional'
  connectedCount?: number
  activeViewersCount?: number
  viewers?: AdminViewerEntry[]
}

type AdminReportViewer = {
  enrollment: string
  name: string
  totalTimeMs: number
}

type AdminStreamReport = {
  durationMs: number
  averageTimeMs: number
  viewers?: AdminReportViewer[]
}

type AdminJoinResponse = {
  success: boolean
  error?: string
  state?: AdminRoomState
}

type ViewerFilterStatus = 'all' | 'focused' | 'background' | 'offline'

const normalizeSearch = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

const formatMs = (ms: number): string => {
  const safeMs = Math.max(0, Number.isFinite(ms) ? ms : 0)
  const totalSeconds = Math.floor(safeMs / 1000)
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

export default function AdminDashboardPage() {
  const [isConnected, setIsConnected] = useState(false)
  const [error, setError] = useState('')
  const [roomState, setRoomState] = useState<AdminRoomState | null>(null)
  const [report, setReport] = useState<AdminStreamReport | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ViewerFilterStatus>('all')

  useEffect(() => {
    const urlToken = window.location.hash.replace('#', '').trim()
    if (!urlToken) {
      const id = window.setTimeout(() => {
        setError(
          'Token de acesso não encontrado na URL. Escaneie novamente o QR Code no computador do professor.'
        )
      }, 0)
      return () => window.clearTimeout(id)
    }

    const s = io()

    s.on('connect', () => {
      setIsConnected(true)
      s.emit('admin:join', { token: urlToken }, (res: AdminJoinResponse) => {
        if (!res?.success) {
          setError(res?.error || 'Não foi possível validar o token de acesso.')
        } else if (res.state) {
          setRoomState(res.state)
          setError('')
        }
      })
    })

    s.on('disconnect', () => {
      setIsConnected(false)
    })

    s.on('room:state_update', (state: AdminRoomState) => {
      setRoomState(state)
      if (state?.isStreaming) {
        setReport(null)
      }
    })

    s.on('host:stream_report', (rep: AdminStreamReport) => {
      setReport(rep)
    })

    return () => {
      s.disconnect()
    }
  }, [])

  const viewers = useMemo(() => roomState?.viewers ?? [], [roomState?.viewers])

  const counts = useMemo(() => {
    let focused = 0
    let background = 0
    let offline = 0

    for (const v of viewers) {
      if (v.isViewing) focused += 1
      else if (v.isOnline) background += 1
      else offline += 1
    }

    return {
      all: viewers.length,
      focused,
      background,
      offline,
    }
  }, [viewers])

  const filteredLiveViewers = useMemo(() => {
    const q = normalizeSearch(searchQuery)
    return viewers.filter((v) => {
      if (statusFilter === 'focused' && !v.isViewing) return false
      if (statusFilter === 'background' && (v.isViewing || !v.isOnline)) return false
      if (statusFilter === 'offline' && v.isOnline) return false

      if (!q) return true
      return (
        normalizeSearch(v.name || '').includes(q) ||
        normalizeSearch(v.enrollment || '').includes(q)
      )
    })
  }, [viewers, searchQuery, statusFilter])

  const filteredReportViewers = useMemo(() => {
    const list = report?.viewers ?? []
    const q = normalizeSearch(searchQuery)
    if (!q) return list
    return list.filter(
      (v) =>
        normalizeSearch(v.name || '').includes(q) ||
        normalizeSearch(v.enrollment || '').includes(q)
    )
  }, [report?.viewers, searchQuery])

  const isInstitutional = roomState?.appMode === 'institutional'

  if (error) {
    return (
      <div className="min-h-dvh bg-[#131314] text-[#e3e3e3] flex items-center justify-center p-5">
        <div className="w-full max-w-md rounded-3xl bg-[#202124] border border-[var(--m3-outline-variant)]/50 p-7 text-center space-y-4 shadow-xl m3-animate-in">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--m3-error-container)] text-[var(--m3-error)] flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-xl font-semibold tracking-tight text-[var(--m3-on-surface)]">
              Acesso não autorizado
            </h1>
            <p className="text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">{error}</p>
          </div>
        </div>
      </div>
    )
  }

  if (!roomState && !report) {
    return (
      <div className="min-h-dvh bg-[#131314] text-[#e3e3e3] flex flex-col items-center justify-center gap-3 p-5">
        <div
          role="status"
          aria-label="Conectando ao painel do professor"
          className="w-10 h-10 rounded-full border-3 border-[#a8c7fa] border-t-transparent animate-spin"
        />
        <p className="text-sm text-[var(--m3-on-surface-variant)]">
          Sincronizando com o transmissor local...
        </p>
      </div>
    )
  }

  return (
    <div
      data-mode={isInstitutional ? 'institutional' : 'normal'}
      className="min-h-dvh bg-[#131314] text-[#e3e3e3] flex flex-col"
    >
      {/* Compact Sticky Top App Bar */}
      <header className="sticky top-0 z-30 h-14 px-4 sm:px-6 flex items-center justify-between gap-3 bg-[#131314]/95 backdrop-blur-md border-b border-[var(--m3-outline-variant)]/40">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0">
            <ShieldCheck className="w-5 h-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="text-sm sm:text-base font-semibold tracking-tight text-[var(--m3-on-surface)] truncate">
              Painel do Professor
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {report ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#0842a0] text-[#d3e3fd]">
              <CheckCircle2 className="w-3.5 h-3.5 text-[#a8c7fa]" aria-hidden="true" />
              <span>Encerrada</span>
            </span>
          ) : roomState?.isStreaming ? (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[var(--m3-live-container)] text-[#81c995] border border-[#81c995]/30">
              <span className="w-2 h-2 rounded-full bg-[#81c995]" aria-hidden="true" />
              <span>Ao vivo</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[#282a2c] text-[var(--m3-on-surface-variant)]">
              <span>Em espera</span>
            </span>
          )}

          <span
            className="inline-flex items-center justify-center w-8 h-8 rounded-full bg-[#202124] border border-[var(--m3-outline-variant)]/50"
            title={isConnected ? 'Conectado ao servidor local' : 'Reconectando'}
            aria-label={isConnected ? 'Conectado ao servidor local' : 'Reconectando'}
          >
            {isConnected ? (
              <Wifi className="w-4 h-4 text-[#81c995]" aria-hidden="true" />
            ) : (
              <WifiOff className="w-4 h-4 text-[var(--m3-error)]" aria-hidden="true" />
            )}
          </span>
        </div>
      </header>

      <main className="flex-1 w-full max-w-2xl mx-auto p-4 sm:p-6 space-y-5">
        {report ? (
          /* ============================================================
             Session Report View (Stream Ended)
             ============================================================ */
          <div className="space-y-5 m3-animate-in">
            <section
              aria-label="Resumo da sessão"
              className="rounded-3xl bg-[#202124] border border-[var(--m3-outline-variant)]/45 p-5 sm:p-6 space-y-4"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#0842a0]/80 text-[#a8c7fa]">
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Relatório final da aula</span>
                </span>

                {isInstitutional && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium bg-[#282a2c] text-[var(--m3-on-surface-variant)]">
                    <GraduationCap className="w-3.5 h-3.5 text-[#a8c7fa]" aria-hidden="true" />
                    <span>Institucional</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2.5 sm:gap-3">
                <div className="rounded-2xl bg-[#282a2c] p-3.5 space-y-1">
                  <span className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-[#a8c7fa]" aria-hidden="true" />
                    <span>Duração</span>
                  </span>
                  <p className="text-base sm:text-lg font-semibold text-[var(--m3-on-surface)] tabular-nums">
                    {formatMs(report.durationMs)}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#282a2c] p-3.5 space-y-1">
                  <span className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5 text-[#81c995]" aria-hidden="true" />
                    <span>Média foco</span>
                  </span>
                  <p className="text-base sm:text-lg font-semibold text-[#81c995] tabular-nums">
                    {formatMs(report.averageTimeMs)}
                  </p>
                </div>

                <div className="rounded-2xl bg-[#282a2c] p-3.5 space-y-1">
                  <span className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1">
                    <Users className="w-3.5 h-3.5 text-[#a8c7fa]" aria-hidden="true" />
                    <span>Alunos</span>
                  </span>
                  <p className="text-base sm:text-lg font-semibold text-[var(--m3-on-surface)] tabular-nums">
                    {report.viewers?.length ?? 0}
                  </p>
                </div>
              </div>
            </section>

            {/* Search Filter in Report */}
            <div className="relative flex items-center">
              <Search
                className="w-4 h-4 text-[var(--m3-outline)] absolute left-4 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => setSearchQuery(event.target.value)}
                placeholder="Buscar aluno por nome ou matrícula..."
                aria-label="Buscar aluno no relatório"
                className="m3-input pl-11 pr-11 rounded-full bg-[#202124]"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="Limpar busca"
                  title="Limpar busca"
                  className="absolute right-1 min-w-11 min-h-11 rounded-full inline-flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] cursor-pointer"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>

            {/* Attendance List */}
            <section aria-label="Lista de presença" className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                  Lista de presença ({filteredReportViewers.length})
                </h2>
                <span className="text-xs text-[var(--m3-on-surface-variant)]">Tempo focado</span>
              </div>

              {filteredReportViewers.length === 0 ? (
                <div className="rounded-3xl bg-[#202124] border border-[var(--m3-outline-variant)]/40 p-8 text-center text-sm text-[var(--m3-on-surface-variant)]">
                  Nenhum aluno encontrado para esta busca.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredReportViewers.map((v) => {
                    const ratio =
                      report.durationMs > 0
                        ? Math.min(100, Math.round((v.totalTimeMs / report.durationMs) * 100))
                        : 100

                    return (
                      <div
                        key={`${v.enrollment}-${v.name}`}
                        className="rounded-3xl bg-[#202124] border border-[var(--m3-outline-variant)]/40 p-4 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--m3-on-surface)] truncate">
                              {v.name}
                            </p>
                            {v.enrollment && (
                              <p className="text-xs font-mono text-[#a8c7fa] truncate">
                                {v.enrollment}
                              </p>
                            )}
                          </div>

                          <div className="text-right shrink-0">
                            <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold bg-[var(--m3-live-container)] text-[#81c995] tabular-nums">
                              {formatMs(v.totalTimeMs)}
                            </span>
                            <p className="text-[11px] text-[var(--m3-on-surface-variant)] mt-0.5 tabular-nums">
                              {ratio}% da aula
                            </p>
                          </div>
                        </div>

                        <div
                          className="h-1.5 w-full rounded-full bg-[#282a2c] overflow-hidden"
                          aria-hidden="true"
                        >
                          <div
                            className="h-full rounded-full bg-[#81c995]"
                            style={{ width: `${ratio}%` }}
                          />
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        ) : (
          /* ============================================================
             Live Classroom Monitoring View
             ============================================================ */
          <div className="space-y-5 m3-animate-in">
            {/* KPI Tonal Cards */}
            <section aria-label="Indicadores em tempo real" className="grid grid-cols-2 gap-3.5">
              <div className="rounded-3xl bg-[#202124] border border-[var(--m3-outline-variant)]/45 p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--m3-on-surface-variant)]">
                    Conectados
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[#0842a0]/60 text-[#a8c7fa] inline-flex items-center justify-center">
                    <Radio className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
                <div>
                  <p className="text-3xl font-bold text-[var(--m3-on-surface)] tabular-nums">
                    {roomState?.connectedCount ?? 0}
                  </p>
                  <p className="text-xs text-[#a8c7fa] mt-0.5 font-medium">Na rede da sala</p>
                </div>
              </div>

              <div className="rounded-3xl bg-[#202124] border border-[#81c995]/30 p-4 sm:p-5 flex flex-col justify-between gap-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-[var(--m3-on-surface-variant)]">
                    Focados na aula
                  </span>
                  <span className="w-8 h-8 rounded-xl bg-[var(--m3-live-container)] text-[#81c995] inline-flex items-center justify-center">
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  </span>
                </div>
                <div>
                  <p className="text-3xl font-bold text-[#81c995] tabular-nums">
                    {roomState?.activeViewersCount ?? 0}
                  </p>
                  <p className="text-xs text-[#81c995] mt-0.5 font-medium">Assistindo agora</p>
                </div>
              </div>
            </section>

            {/* Student Search Input */}
            <div className="space-y-3">
              <div className="relative flex items-center">
                <Search
                  className="w-4 h-4 text-[var(--m3-outline)] absolute left-4 pointer-events-none"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  placeholder="Filtrar alunos por nome ou matrícula..."
                  aria-label="Filtrar alunos por nome ou matrícula"
                  className="m3-input pl-11 pr-11 rounded-full bg-[#202124]"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpar filtro de busca"
                    title="Limpar busca"
                    className="absolute right-1 min-w-11 min-h-11 rounded-full inline-flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] cursor-pointer"
                  >
                    <X className="w-4 h-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              {/* Quick Filter Chips */}
              <div
                role="group"
                aria-label="Filtrar por presença na tela"
                className="flex items-center gap-2 overflow-x-auto pb-1"
              >
                {(
                  [
                    { id: 'all', label: 'Todos', count: counts.all },
                    { id: 'focused', label: 'Focado na aula', count: counts.focused },
                    { id: 'background', label: 'Em 2º plano', count: counts.background },
                    { id: 'offline', label: 'Offline', count: counts.offline },
                  ] as const
                ).map((chip) => {
                  const active = statusFilter === chip.id
                  return (
                    <button
                      key={chip.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(chip.id)}
                      className={`min-h-11 px-4 rounded-full text-xs font-semibold inline-flex items-center gap-2 shrink-0 cursor-pointer border ${
                        active
                          ? 'bg-[#a8c7fa] text-[#062e6f] border-[#a8c7fa]'
                          : 'bg-[#202124] text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)]/50 hover:bg-[#282a2c]'
                      }`}
                    >
                      <span>{chip.label}</span>
                      <span
                        className={`px-1.5 py-0.5 rounded-full text-[11px] tabular-nums leading-none ${
                          active
                            ? 'bg-[#062e6f]/15 text-[#062e6f]'
                            : 'bg-[#282a2c] text-[var(--m3-on-surface)]'
                        }`}
                      >
                        {chip.count}
                      </span>
                    </button>
                  )
                })}
              </div>
            </div>

            {/* Registered Students List */}
            <section aria-label="Alunos registrados" className="space-y-2.5">
              <div className="flex items-center justify-between px-1">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-[var(--m3-on-surface-variant)]">
                  Alunos na sessão ({filteredLiveViewers.length})
                </h2>
              </div>

              {viewers.length === 0 ? (
                <div className="rounded-3xl bg-[#202124] border border-[var(--m3-outline-variant)]/40 p-8 text-center space-y-2">
                  <Users
                    className="w-8 h-8 text-[var(--m3-outline)] mx-auto"
                    aria-hidden="true"
                  />
                  <p className="text-sm font-medium text-[var(--m3-on-surface)]">
                    Nenhum aluno registrado ainda
                  </p>
                  <p className="text-xs text-[var(--m3-on-surface-variant)]">
                    Os participantes aparecerão aqui assim que entrarem na sala local.
                  </p>
                </div>
              ) : filteredLiveViewers.length === 0 ? (
                <div className="rounded-3xl bg-[#202124] border border-[var(--m3-outline-variant)]/40 p-8 text-center text-sm text-[var(--m3-on-surface-variant)]">
                  Nenhum aluno corresponde ao filtro selecionado.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {filteredLiveViewers.map((v) => {
                    const initial = (v.name || 'A').trim().charAt(0).toUpperCase()

                    return (
                      <div
                        key={`${v.enrollment}-${v.name}`}
                        className="rounded-3xl bg-[#202124] border border-[var(--m3-outline-variant)]/40 p-4 flex items-center justify-between gap-3"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className="w-10 h-10 rounded-full bg-[#282a2c] text-[#a8c7fa] font-semibold text-sm flex items-center justify-center shrink-0 border border-[var(--m3-outline-variant)]/50"
                            aria-hidden="true"
                          >
                            {initial}
                          </div>

                          <div className="min-w-0">
                            <p className="text-sm font-semibold text-[var(--m3-on-surface)] truncate">
                              {v.name}
                            </p>
                            {v.enrollment && (
                              <p className="text-xs font-mono text-[var(--m3-on-surface-variant)] truncate">
                                {v.enrollment}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="shrink-0">
                          {v.isViewing ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--m3-live-container)] text-[#81c995] border border-[#81c995]/30">
                              <span
                                className="w-2 h-2 rounded-full bg-[#81c995]"
                                aria-hidden="true"
                              />
                              <span>Focado na aula</span>
                            </span>
                          ) : v.isOnline ? (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-[var(--m3-warning-container)]/85 text-[var(--m3-warning)] border border-[var(--m3-warning)]/35">
                              <span
                                className="w-2 h-2 rounded-full bg-[var(--m3-warning)]"
                                aria-hidden="true"
                              />
                              <span>Em 2º plano</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#282a2c] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)]/50">
                              <span
                                className="w-2 h-2 rounded-full bg-[var(--m3-outline)]"
                                aria-hidden="true"
                              />
                              <span>Offline</span>
                            </span>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </main>
    </div>
  )
}
