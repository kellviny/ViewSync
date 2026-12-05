'use client'

import { useEffect, useState, useSyncExternalStore } from 'react'
import { io } from 'socket.io-client'
import {
  BarChart3,
  Clock,
  Download,
  Eye,
  Radio,
  Shield,
  ShieldAlert,
  Trophy,
  Users,
  WifiOff,
} from 'lucide-react'

interface AdminViewerPresence {
  enrollment: string
  name: string
  isViewing: boolean
  isOnline: boolean
}

interface AdminRoomState {
  isStreaming: boolean
  connectedCount: number
  activeViewersCount: number
  roomMode?: 'normal' | 'institutional'
  viewers?: AdminViewerPresence[]
}

interface AdminReportViewer {
  enrollment: string
  name: string
  totalTimeMs: number
}

interface AdminStreamReport {
  durationMs: number
  averageTimeMs: number
  minViewer?: AdminReportViewer | null
  maxViewer?: AdminReportViewer | null
  viewers?: AdminReportViewer[]
}

interface AdminJoinResponse {
  success: boolean
  error?: string
  state?: AdminRoomState
}

const formatMs = (ms: number): string => {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000))
  const hours = Math.floor(totalSeconds / 3600)
  const minutes = Math.floor((totalSeconds % 3600) / 60)
  const seconds = totalSeconds % 60

  if (hours > 0) return `${hours}h ${minutes}m ${seconds}s`
  if (minutes > 0) return `${minutes}m ${seconds}s`
  return `${seconds}s`
}

const getInitials = (name: string): string => {
  const trimmed = name.trim()
  if (!trimmed) return 'AL'
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

const subscribeHash = (onStoreChange: () => void) => {
  window.addEventListener('hashchange', onStoreChange)
  return () => window.removeEventListener('hashchange', onStoreChange)
}

const getHashTokenSnapshot = () => window.location.hash.replace('#', '')
const getHashTokenServerSnapshot = (): string | null => null

export default function AdminDashboardPage() {
  const urlToken = useSyncExternalStore(
    subscribeHash,
    getHashTokenSnapshot,
    getHashTokenServerSnapshot
  )
  const [authError, setAuthError] = useState('')
  const [isSocketConnected, setIsSocketConnected] = useState(false)
  const [roomState, setRoomState] = useState<AdminRoomState | null>(null)
  const [report, setReport] = useState<AdminStreamReport | null>(null)

  useEffect(() => {
    if (!urlToken) return

    const s = io()

    s.on('connect', () => {
      setIsSocketConnected(true)
      s.emit('admin:join', { token: urlToken }, (res: AdminJoinResponse) => {
        if (!res?.success) {
          setAuthError(res?.error || 'Falha ao autenticar no painel.')
        } else if (res.state) {
          setAuthError('')
          setRoomState(res.state)
        }
      })
    })

    s.on('disconnect', () => {
      setIsSocketConnected(false)
    })

    s.on('room:state_update', (state: AdminRoomState) => {
      setRoomState(state)
    })

    s.on('host:stream_report', (rep: AdminStreamReport) => {
      setReport(rep)
    })

    return () => {
      s.disconnect()
    }
  }, [urlToken])

  const error = urlToken === '' ? 'Token não fornecido na URL.' : authError

  const handleDownloadReport = () => {
    if (!report) return
    const viewers = report.viewers ?? []
    const text = [
      'RELATÓRIO DE TRANSMISSÃO - VIEWSYNC',
      '===================================',
      `Duração Total: ${formatMs(report.durationMs)}`,
      `Tempo Médio Assistido: ${formatMs(report.averageTimeMs)}`,
      `Total de Alunos Únicos: ${viewers.length}`,
      '',
      'DESTAQUES:',
      `- Maior tempo: ${report.maxViewer ? `${report.maxViewer.name} (${formatMs(report.maxViewer.totalTimeMs)})` : 'Nenhum'}`,
      `- Menor tempo: ${report.minViewer ? `${report.minViewer.name} (${formatMs(report.minViewer.totalTimeMs)})` : 'Nenhum'}`,
      '',
      'LISTA COMPLETA DE PRESENÇA:',
      ...viewers.map((v) => `${v.enrollment} - ${v.name}: ${formatMs(v.totalTimeMs)}`),
    ].join('\n')

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'Relatorio_Aula_ViewSync.txt'
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  if (error) {
    return (
      <div className="min-h-[100dvh] bg-vs-surface-dim text-vs-text-primary flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-vs-surface-container-low rounded-3xl border border-white/10 p-7 text-center shadow-2xl space-y-4 animate-scale-in">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-vs-danger/15 border border-vs-danger/30 flex items-center justify-center">
            <ShieldAlert className="w-7 h-7 text-vs-danger" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-white tracking-tight">Acesso Negado</h1>
            <p className="text-sm text-vs-text-secondary leading-relaxed">{error}</p>
          </div>
          <p className="text-xs text-white/35 pt-2 border-t border-white/10">
            Escaneie novamente o QR Code exibido no aplicativo do professor.
          </p>
        </div>
      </div>
    )
  }

  if (!roomState && !report) {
    return (
      <div className="min-h-[100dvh] bg-vs-surface-dim text-vs-text-primary flex items-center justify-center p-4">
        <div className="bg-vs-surface-container-low rounded-3xl border border-white/10 px-8 py-7 flex flex-col items-center gap-4 shadow-xl animate-fade-in">
          <div className="w-9 h-9 border-[3px] border-vs-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-vs-text-secondary">
            Conectando ao painel remoto...
          </p>
        </div>
      </div>
    )
  }

  const viewers = roomState?.viewers ?? []
  const reportViewers = report?.viewers ?? []

  return (
    <div className="relative min-h-[100dvh] bg-vs-surface-dim text-vs-text-primary">
      {/* Luzes sutis M3 no fundo */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-vs-primary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-vs-primary-container/15 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4 py-5 sm:px-6 sm:py-8 space-y-5 animate-fade-in">
        {/* Cabeçalho M3 */}
        <header className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-4 sm:p-5 flex items-center justify-between gap-3 shadow-card">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-vs-primary/15 border border-vs-primary/25 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-vs-primary" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
                Painel do Professor
              </h1>
              <p className="text-xs text-vs-text-secondary truncate">
                {report ? 'Sessão encerrada • Relatório final' : 'Monitoramento remoto em tempo real'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isSocketConnected && !report && (
              <span
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-vs-danger/15 border border-vs-danger/30 text-[11px] font-medium text-vs-danger"
                title="Conexão perdida com o transmissor"
              >
                <WifiOff className="w-3 h-3" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}

            {report ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-vs-text-secondary">
                <span className="w-2 h-2 rounded-full bg-vs-text-secondary" />
                Encerrada
              </span>
            ) : roomState?.isStreaming ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-vs-live/15 border border-vs-live/30 text-xs font-semibold text-vs-live">
                <span className="w-2 h-2 rounded-full bg-vs-live animate-pulse" />
                AO VIVO
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-vs-primary/15 border border-vs-primary/30 text-xs font-medium text-vs-primary">
                <span className="w-2 h-2 rounded-full bg-vs-primary" />
                Aguardando
              </span>
            )}
          </div>
        </header>

        {report ? (
          <div className="space-y-5">
            {/* Cartão de Resumo do Relatório Final */}
            <section className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-5 sm:p-6 space-y-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-vs-live/15 border border-vs-live/25 flex items-center justify-center">
                    <Trophy className="w-4 h-4 text-vs-live" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-white">Relatório Final</h2>
                    <p className="text-xs text-vs-text-secondary">Resumo da sessão transmitida</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleDownloadReport}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-vs-primary text-vs-on-primary text-xs font-semibold hover:brightness-110 active:scale-95 transition-all cursor-pointer shadow-md shadow-vs-primary/20"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Baixar .TXT</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="p-4 rounded-2xl bg-vs-surface-container border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-vs-text-secondary">
                    <Clock className="w-3.5 h-3.5 text-vs-primary" />
                    <span>Duração</span>
                  </div>
                  <p className="text-xl font-bold text-white tabular-nums">
                    {formatMs(report.durationMs)}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-vs-surface-container border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-vs-text-secondary">
                    <BarChart3 className="w-3.5 h-3.5 text-vs-live" />
                    <span>Tempo Médio</span>
                  </div>
                  <p className="text-xl font-bold text-white tabular-nums">
                    {formatMs(report.averageTimeMs)}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-vs-surface-container border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-vs-text-secondary">
                    <Users className="w-3.5 h-3.5 text-vs-primary" />
                    <span>Total de Alunos</span>
                  </div>
                  <p className="text-xl font-bold text-white tabular-nums">
                    {reportViewers.length}
                  </p>
                </div>
              </div>

              {(report.maxViewer || report.minViewer) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {report.maxViewer && (
                    <div className="p-3.5 rounded-2xl bg-vs-live/10 border border-vs-live/20">
                      <p className="text-[11px] font-medium text-vs-live">Maior permanência</p>
                      <p className="text-sm font-semibold text-white truncate mt-0.5">
                        {report.maxViewer.name}
                      </p>
                      <p className="text-xs font-mono text-vs-text-secondary mt-0.5">
                        {formatMs(report.maxViewer.totalTimeMs)}
                      </p>
                    </div>
                  )}
                  {report.minViewer && (
                    <div className="p-3.5 rounded-2xl bg-white/5 border border-white/10">
                      <p className="text-[11px] font-medium text-vs-text-secondary">Menor permanência</p>
                      <p className="text-sm font-semibold text-white truncate mt-0.5">
                        {report.minViewer.name}
                      </p>
                      <p className="text-xs font-mono text-vs-text-secondary mt-0.5">
                        {formatMs(report.minViewer.totalTimeMs)}
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Lista de Presença Final */}
            <section className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3 shadow-card">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold text-white">Lista de Presença</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-vs-surface-container text-xs font-medium text-vs-text-secondary tabular-nums">
                  {reportViewers.length}
                </span>
              </div>

              {reportViewers.length === 0 ? (
                <div className="py-8 text-center text-sm text-vs-text-secondary">
                  Nenhum aluno contabilizado nesta transmissão.
                </div>
              ) : (
                <div className="space-y-2">
                  {reportViewers.map((v) => (
                    <div
                      key={`${v.enrollment}-${v.name}`}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-vs-surface-container border border-white/5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-vs-surface-container-high border border-white/10 flex items-center justify-center text-xs font-bold text-vs-primary shrink-0">
                          {getInitials(v.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{v.name}</p>
                          <p className="text-xs font-mono text-vs-text-secondary truncate">
                            {v.enrollment}
                          </p>
                        </div>
                      </div>

                      <span className="px-3 py-1 rounded-full bg-vs-primary/15 border border-vs-primary/25 text-xs font-mono font-semibold text-vs-primary shrink-0 tabular-nums">
                        {formatMs(v.totalTimeMs)}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        ) : (
          <div className="space-y-5">
            {/* Indicadores ao vivo */}
            <div className="grid grid-cols-2 gap-3 sm:gap-4">
              <div className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-4 sm:p-5 flex flex-col gap-3 shadow-card">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-vs-primary/15 border border-vs-primary/25 flex items-center justify-center">
                    <Radio className="w-5 h-5 text-vs-primary" />
                  </div>
                  <span className="text-xs font-medium text-vs-text-secondary">Na Rede</span>
                </div>
                <span className="text-3xl sm:text-4xl font-bold text-white tabular-nums">
                  {roomState?.connectedCount || 0}
                </span>
              </div>

              <div className="bg-vs-surface-container-low rounded-3xl border border-vs-live/25 p-4 sm:p-5 flex flex-col gap-3 shadow-card">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-vs-live/15 border border-vs-live/25 flex items-center justify-center">
                    <Eye className="w-5 h-5 text-vs-live" />
                  </div>
                  <span className="text-xs font-medium text-vs-text-secondary">Assistindo</span>
                </div>
                <span className="text-3xl sm:text-4xl font-bold text-white tabular-nums">
                  {roomState?.activeViewersCount || 0}
                </span>
              </div>
            </div>

            {/* Lista de Alunos Registrados */}
            <section className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3 shadow-card">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold text-white">Alunos Registrados</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-vs-surface-container text-xs font-medium text-vs-text-secondary tabular-nums">
                  {viewers.length}
                </span>
              </div>

              {viewers.length === 0 ? (
                <div className="py-8 flex flex-col items-center justify-center text-center gap-2 text-vs-text-secondary">
                  <Users className="w-8 h-8 text-white/20" />
                  <p className="text-sm font-medium text-white/70">Nenhum aluno registrado</p>
                  <p className="text-xs text-white/40 max-w-xs">
                    Os alunos que entrarem na transmissão aparecerão aqui com status em tempo real.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  {viewers.map((v) => (
                    <div
                      key={`${v.enrollment}-${v.name}`}
                      className="flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-vs-surface-container border border-white/5"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-10 h-10 rounded-full bg-vs-surface-container-high border border-white/10 flex items-center justify-center text-xs font-bold text-vs-primary shrink-0">
                          {getInitials(v.name)}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{v.name}</p>
                          <p className="text-xs font-mono text-vs-text-secondary truncate">
                            {v.enrollment}
                          </p>
                        </div>
                      </div>

                      <div className="shrink-0">
                        {v.isViewing ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-vs-live/15 text-vs-live border border-vs-live/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-vs-live animate-pulse" />
                            Assistindo
                          </span>
                        ) : v.isOnline ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-vs-primary/15 text-vs-primary border border-vs-primary/30">
                            <span className="w-1.5 h-1.5 rounded-full bg-vs-primary" />
                            Conectado
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-white/5 text-vs-text-secondary border border-white/10">
                            <span className="w-1.5 h-1.5 rounded-full bg-vs-text-secondary" />
                            Desconectado
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
