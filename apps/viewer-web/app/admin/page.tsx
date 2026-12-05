'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { io, type Socket } from 'socket.io-client'
import {
  BarChart3,
  Clock,
  Download,
  Eye,
  Hand,
  Lock,
  MessageSquare,
  Pause,
  Pin,
  PinOff,
  Play,
  Radio,
  Send,
  Shield,
  ShieldAlert,
  Trophy,
  Users,
  WifiOff,
  X,
} from 'lucide-react'
import type {
  ChatMessage,
  ChatMode,
  RoomState,
  ViewerPresence,
} from '../../src/domain/models/RoomState'
import { getServerOrigin } from '../../src/infrastructure/signaling/serverOrigin'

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
  state?: RoomState
  messages?: ChatMessage[]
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

const formatTime = (ts: number): string =>
  new Date(ts).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })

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
  const [roomState, setRoomState] = useState<RoomState | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [report, setReport] = useState<AdminStreamReport | null>(null)

  const [chatInput, setChatInput] = useState('')
  const [replyRecipient, setReplyRecipient] = useState<string>('all')

  const socketRef = useRef<Socket | null>(null)
  const chatEndRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!urlToken) return

    const s = io(getServerOrigin(), { reconnectionDelay: 1000, reconnectionAttempts: Infinity })
    socketRef.current = s

    s.on('connect', () => {
      setIsSocketConnected(true)
      s.emit('admin:join', { token: urlToken }, (res: AdminJoinResponse) => {
        if (!res?.success) {
          setAuthError(res?.error || 'Falha ao autenticar no painel.')
          return
        }
        setAuthError('')
        if (res.state) {
          setRoomState(res.state)
        }
        if (Array.isArray(res.messages)) {
          setMessages(res.messages)
        }
      })
    })

    s.on('disconnect', () => {
      setIsSocketConnected(false)
    })

    s.on('room:state_update', (state: RoomState) => {
      setRoomState(state)
    })

    s.on('chat:history', (payload: ChatMessage[] | { messages?: ChatMessage[] }) => {
      const list = Array.isArray(payload) ? payload : (payload?.messages ?? [])
      setMessages(list)
    })

    s.on('chat:message', (msg: ChatMessage) => {
      if (!msg?.id) return
      setMessages((prev) => {
        if (prev.some((m) => m.id === msg.id)) return prev
        return [...prev, msg]
      })
    })

    s.on('chat:cleared', () => {
      setMessages([])
    })

    s.on('host:stream_report', (rep: AdminStreamReport) => {
      setReport(rep)
    })

    return () => {
      socketRef.current = null
      s.disconnect()
    }
  }, [urlToken])

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  const viewers: ViewerPresence[] = useMemo(
    () => roomState?.viewers ?? [],
    [roomState?.viewers]
  )

  const handsQueue = useMemo(
    () =>
      viewers
        .filter((v) => v.handRaisedAt != null)
        .sort((a, b) => (a.handRaisedAt ?? 0) - (b.handRaisedAt ?? 0)),
    [viewers]
  )

  const viewerNameByEnrollment = useMemo(() => {
    const map = new Map<string, string>()
    for (const viewer of viewers) {
      map.set(viewer.enrollment, viewer.name)
    }
    return map
  }, [viewers])

  const error = urlToken === '' ? 'Token não fornecido na URL.' : authError

  const chatMode: ChatMode = roomState?.chatMode ?? 'all'
  const chatPaused = Boolean(roomState?.chatPaused)
  const pinnedMessage = roomState?.pinnedMessage ?? null

  const handleLowerHand = (enrollment: string) => {
    socketRef.current?.emit('hand:lower', { enrollment })
  }

  const handleLowerAllHands = () => {
    socketRef.current?.emit('hand:lower_all')
  }

  const handleSetChatMode = (mode: ChatMode) => {
    socketRef.current?.emit('chat:set_mode', mode)
  }

  const handleToggleChatPaused = () => {
    socketRef.current?.emit('chat:set_paused', !chatPaused)
  }

  const handlePinMessage = (messageId: string | null) => {
    socketRef.current?.emit('chat:pin', { messageId })
  }

  const handleSendChat = (e: React.FormEvent) => {
    e.preventDefault()
    const text = chatInput.trim()
    if (!text) return
    socketRef.current?.emit('chat:send', {
      text,
      recipient: replyRecipient || 'all',
    })
    setChatInput('')
  }

  const handleDownloadReport = () => {
    if (!report) return
    const list = report.viewers ?? []
    const text = [
      'RELATÓRIO DE TRANSMISSÃO - VIEWSYNC',
      '===================================',
      `Duração Total: ${formatMs(report.durationMs)}`,
      `Tempo Médio Assistido: ${formatMs(report.averageTimeMs)}`,
      `Total de Alunos Únicos: ${list.length}`,
      '',
      'DESTAQUES:',
      `- Maior tempo: ${report.maxViewer ? `${report.maxViewer.name} (${formatMs(report.maxViewer.totalTimeMs)})` : 'Nenhum'}`,
      `- Menor tempo: ${report.minViewer ? `${report.minViewer.name} (${formatMs(report.minViewer.totalTimeMs)})` : 'Nenhum'}`,
      '',
      'LISTA COMPLETA DE PRESENÇA:',
      ...list.map((v) => `${v.enrollment} - ${v.name}: ${formatMs(v.totalTimeMs)}`),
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

  const reportViewers = report?.viewers ?? []
  const effectiveRecipient =
    replyRecipient !== 'all' && !viewerNameByEnrollment.has(replyRecipient)
      ? replyRecipient
      : replyRecipient
  const activeRecipientName =
    effectiveRecipient !== 'all'
      ? viewerNameByEnrollment.get(effectiveRecipient) ?? effectiveRecipient
      : null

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

            {/* Fila de Mãos Levantadas */}
            <section
              className={`bg-vs-surface-container-low rounded-3xl border p-4 sm:p-5 space-y-3 shadow-card transition-colors ${
                handsQueue.length > 0 ? 'border-[#f9ab00]/35' : 'border-white/10'
              }`}
            >
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      handsQueue.length > 0
                        ? 'bg-[#f9ab00]/20 text-[#f9ab00] border border-[#f9ab00]/30'
                        : 'bg-white/5 text-vs-text-secondary border border-white/10'
                    }`}
                  >
                    <Hand className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-white">Fila de Mãos Levantadas</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                      handsQueue.length > 0
                        ? 'bg-[#f9ab00] text-black'
                        : 'bg-vs-surface-container text-vs-text-secondary'
                    }`}
                  >
                    {handsQueue.length}
                  </span>
                </div>

                {handsQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={handleLowerAllHands}
                    className="px-3 py-1.5 rounded-full bg-white/10 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white transition-colors cursor-pointer active:scale-95"
                  >
                    Abaixar todas
                  </button>
                )}
              </div>

              {handsQueue.length === 0 ? (
                <p className="text-xs text-vs-text-secondary px-1 py-2">
                  Nenhuma mão levantada no momento.
                </p>
              ) : (
                <div className="space-y-2">
                  {handsQueue.map((student, index) => (
                    <div
                      key={student.enrollment}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#f9ab00]/10 border border-[#f9ab00]/25 animate-fade-in"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#f9ab00] text-black text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          #{index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-white truncate">{student.name}</p>
                          <p className="text-[11px] font-mono text-vs-text-secondary truncate">
                            {student.enrollment}
                            {student.handRaisedAt ? ` • ${formatTime(student.handRaisedAt)}` : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLowerHand(student.enrollment)}
                        className="px-3 py-1.5 rounded-full bg-black/40 hover:bg-black/65 border border-[#f9ab00]/30 text-xs font-semibold text-[#f9ab00] hover:text-white transition-colors cursor-pointer shrink-0 active:scale-95"
                      >
                        Abaixar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Painel de Chat da Turma */}
            <section className="bg-vs-surface-container-low rounded-3xl border border-white/10 overflow-hidden shadow-card">
              {/* Cabeçalho e Controles do Chat */}
              <div className="p-4 sm:px-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-vs-primary/15 border border-vs-primary/25 flex items-center justify-center text-vs-primary">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-white">Chat da Turma</h3>
                    <p className="text-[11px] text-vs-text-secondary">
                      {messages.length} {messages.length === 1 ? 'mensagem' : 'mensagens'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* Alternar Modo Aberto / Privado */}
                  <div className="flex items-center gap-1 bg-black/40 p-1 rounded-full border border-white/10">
                    <button
                      type="button"
                      onClick={() => handleSetChatMode('all')}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                        chatMode === 'all'
                          ? 'bg-vs-primary text-vs-on-primary shadow-sm'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      Aberto
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSetChatMode('direct')}
                      className={`px-3 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                        chatMode === 'direct'
                          ? 'bg-vs-primary text-vs-on-primary shadow-sm'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      Privado
                    </button>
                  </div>

                  {/* Pausar / Retomar Chat */}
                  <button
                    type="button"
                    onClick={handleToggleChatPaused}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-semibold border transition-all cursor-pointer active:scale-95 ${
                      chatPaused
                        ? 'bg-vs-live/15 border-vs-live/30 text-vs-live hover:bg-vs-live/25'
                        : 'bg-[#f9ab00]/15 border-[#f9ab00]/30 text-[#f9ab00] hover:bg-[#f9ab00]/25'
                    }`}
                  >
                    {chatPaused ? (
                      <>
                        <Play className="w-3 h-3 fill-current" />
                        <span>Retomar</span>
                      </>
                    ) : (
                      <>
                        <Pause className="w-3 h-3" />
                        <span>Pausar</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Banner de Mensagem Fixada (Pin) */}
              {pinnedMessage && (
                <div className="mx-4 mt-3 p-3 rounded-2xl bg-vs-primary/10 border border-vs-primary/25 flex items-start gap-2.5">
                  <Pin className="w-4 h-4 text-vs-primary fill-vs-primary shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-vs-primary truncate">
                        Fixado • {pinnedMessage.senderName}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePinMessage(null)}
                        title="Desfixar mensagem"
                        className="inline-flex items-center gap-1 text-[11px] text-white/60 hover:text-white cursor-pointer shrink-0"
                      >
                        <PinOff className="w-3.5 h-3.5" />
                        <span>Desfixar</span>
                      </button>
                    </div>
                    <p className="text-xs text-white/90 mt-0.5 break-words selectable">
                      {pinnedMessage.text}
                    </p>
                  </div>
                </div>
              )}

              {/* Lista de Mensagens */}
              <div className="p-4 max-h-80 sm:max-h-96 overflow-y-auto space-y-3">
                {messages.length === 0 ? (
                  <div className="py-8 text-center text-xs text-vs-text-secondary">
                    Nenhuma mensagem enviada nesta sessão ainda.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isHost = msg.senderRole === 'host'
                    const isPrivate = Boolean(msg.recipient && msg.recipient !== 'all')
                    const isPinned = pinnedMessage?.id === msg.id
                    const targetLabel =
                      msg.recipient === 'host'
                        ? 'Professor'
                        : viewerNameByEnrollment.get(msg.recipient) ?? msg.recipient

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isHost ? 'items-end' : 'items-start'} animate-fade-in`}
                      >
                        <div className="flex items-center gap-1.5 mb-1 px-1 flex-wrap">
                          <span className="text-[11px] font-semibold text-vs-text-secondary">
                            {msg.senderName}
                          </span>

                          {isPrivate && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#f9ab00]/15 text-[#f9ab00] text-[9px] font-semibold">
                              <Lock className="w-2.5 h-2.5" />
                              <span>Privado → {targetLabel}</span>
                            </span>
                          )}

                          <span className="text-[10px] text-white/35 tabular-nums">
                            {formatTime(msg.timestamp)}
                          </span>

                          {!isHost && (
                            <button
                              type="button"
                              onClick={() => setReplyRecipient(msg.senderId)}
                              className="text-[10px] font-semibold text-vs-primary hover:underline cursor-pointer ml-1"
                            >
                              Responder
                            </button>
                          )}

                          {!isPrivate && (
                            <button
                              type="button"
                              onClick={() => handlePinMessage(isPinned ? null : msg.id)}
                              title={isPinned ? 'Desfixar' : 'Fixar mensagem'}
                              className={`p-1 rounded transition-colors cursor-pointer ${
                                isPinned
                                  ? 'text-vs-primary'
                                  : 'text-white/40 hover:text-vs-primary'
                              }`}
                            >
                              <Pin className={`w-3 h-3 ${isPinned ? 'fill-vs-primary' : ''}`} />
                            </button>
                          )}
                        </div>

                        <div
                          className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed break-words selectable ${
                            isHost
                              ? 'bg-vs-primary-container text-white rounded-tr-xs'
                              : 'bg-vs-surface-container text-vs-text-primary border border-white/10 rounded-tl-xs'
                          }`}
                        >
                          {msg.text}
                        </div>
                      </div>
                    )
                  })
                )}
                <div ref={chatEndRef} />
              </div>

              {/* Seletor de Destinatário + Formulário de Resposta */}
              <form
                onSubmit={handleSendChat}
                className="p-3.5 border-t border-white/10 bg-vs-surface-container/40 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <label
                      htmlFor="admin-chat-recipient"
                      className="text-[11px] font-medium text-vs-text-secondary shrink-0"
                    >
                      Enviar para:
                    </label>
                    <select
                      id="admin-chat-recipient"
                      value={replyRecipient}
                      onChange={(e) => setReplyRecipient(e.target.value)}
                      className="flex-1 min-w-0 max-w-xs px-3 py-1.5 rounded-full bg-vs-surface-container border border-white/10 text-xs text-white focus:border-vs-primary outline-none"
                    >
                      <option value="all">Todos da turma</option>
                      {viewers.map((v) => (
                        <option key={v.enrollment} value={v.enrollment}>
                          {v.name} ({v.enrollment})
                        </option>
                      ))}
                    </select>
                  </div>

                  {activeRecipientName && (
                    <button
                      type="button"
                      onClick={() => setReplyRecipient('all')}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#f9ab00]/15 border border-[#f9ab00]/25 text-[11px] font-semibold text-[#f9ab00] cursor-pointer"
                    >
                      <span>Privado: {activeRecipientName}</span>
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>

                <div className="relative flex items-center">
                  <input
                    type="text"
                    value={chatInput}
                    onChange={(e) => setChatInput(e.target.value)}
                    placeholder={
                      activeRecipientName
                        ? `Responder em privado para ${activeRecipientName}...`
                        : 'Escreva um aviso ou resposta para toda a turma...'
                    }
                    maxLength={1000}
                    className="w-full pl-4 pr-11 py-2.5 rounded-full bg-vs-surface-container border border-white/10 text-xs text-white placeholder-white/35 focus:border-vs-primary focus:bg-vs-surface-container-high transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    title="Enviar mensagem"
                    aria-label="Enviar mensagem"
                    className="absolute right-1.5 w-7 h-7 rounded-full bg-vs-primary text-vs-on-primary flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 ml-0.5" />
                  </button>
                </div>
              </form>
            </section>

            {/* Lista de Alunos Registrados */}
            <section className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3 shadow-card">
              <div className="flex items-center justify-between px-1">
                <h3 className="text-sm font-semibold text-white">Alunos Registrados</h3>
                <span className="px-2.5 py-0.5 rounded-full bg-vs-surface-container text-xs font-medium text-vs-text-secondary tabular-nums">
                  {roomState?.totalUniqueCount ?? viewers.length}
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
                          <div className="flex items-center gap-1.5">
                            <p className="text-sm font-semibold text-white truncate">{v.name}</p>
                            {v.handRaisedAt != null && (
                              <span
                                className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#f9ab00]/20 text-[#f9ab00] text-[10px] font-semibold shrink-0"
                                title="Mão levantada"
                              >
                                <Hand className="w-2.5 h-2.5" />
                              </span>
                            )}
                          </div>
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
