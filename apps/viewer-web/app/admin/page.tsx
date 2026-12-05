'use client'

import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { io, type Socket } from 'socket.io-client'
import {
  Activity,
  BarChart3,
  Clock,
  Eye,
  FileCheck,
  FileSpreadsheet,
  FileText,
  FolderUp,
  Globe,
  Hand,
  Lock,
  LockOpen,
  MessageSquare,
  MessageSquareOff,
  Pin,
  PinOff,
  Radio,
  Search,
  Send,
  Shield,
  ShieldAlert,
  Trophy,
  Users,
  UserX,
  WifiOff,
  X,
} from 'lucide-react'
import type {
  ChatMessage,
  ChatMode,
  RoomMode,
  RoomState,
  StreamReport,
  StreamReportViewer,
  StudentUpload,
  ViewerPresence,
} from '../../src/domain/models/RoomState'
import { getServerOrigin } from '../../src/infrastructure/signaling/serverOrigin'

type ChatPolicy = 'off' | 'direct' | 'all'

interface AdminJoinResponse {
  success: boolean
  error?: string
  state?: RoomState
  messages?: ChatMessage[]
  uploads?: StudentUpload[] | { uploads?: StudentUpload[] }
}

const extractUploadsList = (
  payload: StudentUpload[] | { uploads?: StudentUpload[] } | undefined
): StudentUpload[] | null => {
  if (!payload) return null
  if (Array.isArray(payload)) return payload
  if (Array.isArray(payload.uploads)) return payload.uploads
  return null
}

const formatFileSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1)
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

const formatViewerIdentifier = (enrollment: string, roomMode: RoomMode): string => {
  if (roomMode === 'normal' && enrollment.toUpperCase().startsWith('VIS-')) {
    return `Visitante • ${enrollment}`
  }
  return enrollment
}

const clampPercent = (value?: number): number => {
  if (typeof value !== 'number' || Number.isNaN(value)) return 0
  return Math.round(Math.min(100, Math.max(0, value)))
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

const formatTimeWithSeconds = (ts?: number | null): string => {
  if (!ts) return '--:--'
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

const escapeCsvCell = (value: string | number): string => {
  const raw = String(value)
  if (/[;"\r\n]/.test(raw)) {
    return `"${raw.replace(/"/g, '""')}"`
  }
  return raw
}

const triggerBlobDownload = (blob: Blob, filename: string): void => {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

const getProgressBarColor = (pct: number): string => {
  if (pct >= 70) return 'bg-[#46d378]'
  if (pct >= 40) return 'bg-[#f9ab00]'
  return 'bg-vs-danger'
}

const getRankBadgeStyle = (rank: number): string => {
  if (rank === 1) return 'bg-[#f9ab00]/20 text-[#f9ab00] border-[#f9ab00]/40'
  if (rank === 2) return 'bg-slate-300/15 text-slate-200 border-slate-300/30'
  if (rank === 3) return 'bg-amber-600/20 text-amber-400 border-amber-500/35'
  return 'bg-white/5 text-vs-text-secondary border-white/10'
}

const getInitials = (name: string): string => {
  const trimmed = name.trim()
  if (!trimmed) return 'AL'
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

interface StudentSearchBarProps {
  value: string
  onChange: (value: string) => void
  placeholder?: string
}

const StudentSearchBar = ({
  value,
  onChange,
  placeholder = 'Buscar aluno por nome ou matrícula...',
}: StudentSearchBarProps) => (
  <div className="relative">
    <Search className="w-4 h-4 text-vs-text-secondary absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="w-full pl-10 pr-9 py-2 rounded-full bg-vs-surface-container border border-white/10 text-xs text-white placeholder-white/35 focus:border-vs-primary focus:bg-vs-surface-container-high transition-colors outline-none"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Limpar busca"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-white/50 hover:text-white cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    )}
  </div>
)

const EmptySearchState = ({ query, onClear }: { query: string; onClear: () => void }) => (
  <div className="py-8 text-center text-xs text-vs-text-secondary space-y-2">
    <p>Nenhum aluno encontrado para &ldquo;{query.trim()}&rdquo;.</p>
    <button
      type="button"
      onClick={onClear}
      className="px-3 py-1 rounded-full bg-white/10 hover:bg-white/15 text-white font-medium cursor-pointer"
    >
      Limpar filtro
    </button>
  </div>
)

interface StudentMetricsGridProps {
  firstJoinedAt?: number
  lastLeftAt?: number | null
  showLastLeft?: boolean
  focusLossCount?: number
  awayTimeMs?: number
  reconnectCount?: number
  interactionsCount?: number
}

const StudentMetricsGrid = ({
  firstJoinedAt,
  lastLeftAt,
  showLastLeft = false,
  focusLossCount = 0,
  awayTimeMs = 0,
  reconnectCount = 0,
  interactionsCount,
}: StudentMetricsGridProps) => (
  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-2 border-t border-white/5 text-[11px]">
    <div className="px-2.5 py-1.5 rounded-xl bg-black/25 border border-white/5">
      <span className="text-white/45 block text-[10px]">1ª entrada</span>
      <span className="font-mono text-vs-text-primary font-medium tabular-nums">
        {formatTimeWithSeconds(firstJoinedAt)}
      </span>
    </div>

    <div className="px-2.5 py-1.5 rounded-xl bg-black/25 border border-white/5">
      <span className="text-white/45 block text-[10px]">Saídas da tela</span>
      <span className="font-mono text-vs-text-primary font-medium tabular-nums">
        {focusLossCount} ({formatMs(awayTimeMs)})
      </span>
    </div>

    <div className="px-2.5 py-1.5 rounded-xl bg-black/25 border border-white/5 col-span-2 sm:col-span-1">
      <span className="text-white/45 block text-[10px]">
        {showLastLeft ? 'Última saída • Reconexões' : 'Reconexões'}
      </span>
      <span className="font-mono text-vs-text-primary font-medium tabular-nums">
        {showLastLeft
          ? `${lastLeftAt ? formatTimeWithSeconds(lastLeftAt) : 'Até o fim'} • ${reconnectCount}x`
          : `${reconnectCount}`}
        {typeof interactionsCount === 'number' && !showLastLeft ? ` • ${interactionsCount} interações` : ''}
      </span>
    </div>
  </div>
)

const StudentUploadRow = ({
  upload,
  roomMode,
  showBadge = false,
}: {
  upload: StudentUpload
  roomMode: RoomMode
  showBadge?: boolean
}) => (
  <div className="p-3 rounded-2xl bg-vs-surface-container border border-white/5 flex items-center justify-between gap-3 animate-fade-in">
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-9 h-9 rounded-xl bg-vs-live/15 border border-vs-live/25 flex items-center justify-center text-vs-live shrink-0">
        <FileCheck className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-white truncate" title={upload.fileName}>
          {upload.fileName}
        </p>
        <p className="text-[11px] text-vs-text-secondary truncate">
          {upload.studentName} •{' '}
          <span className="font-mono">
            {formatViewerIdentifier(upload.enrollment, roomMode)}
          </span>
        </p>
      </div>
    </div>

    <div className="flex items-center gap-2.5 shrink-0">
      <div className="text-right text-[11px] font-mono text-vs-text-secondary tabular-nums">
        <span className="block text-white font-semibold">{formatFileSize(upload.size)}</span>
        <span>{formatTimeWithSeconds(upload.uploadedAt)}</span>
      </div>
      {showBadge && (
        <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-vs-live/15 border border-vs-live/25 text-[10px] font-semibold text-vs-live">
          Recebido
        </span>
      )}
    </div>
  </div>
)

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
  const [uploads, setUploads] = useState<StudentUpload[]>([])
  const [report, setReport] = useState<StreamReport | null>(null)

  const [chatInput, setChatInput] = useState('')
  const [replyRecipient, setReplyRecipient] = useState<string>('all')
  const [searchQuery, setSearchQuery] = useState('')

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
        const initialUploads = extractUploadsList(res.uploads)
        if (initialUploads) {
          setUploads(initialUploads)
        }
      })
    })

    s.on('disconnect', () => {
      setIsSocketConnected(false)
    })

    s.on('room:state_update', (state: RoomState) => {
      setRoomState(state)
      if (state.isStreaming) {
        setReport(null)
      }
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

    s.on('uploads:update', (payload: StudentUpload[] | { uploads?: StudentUpload[] }) => {
      const list = extractUploadsList(payload)
      if (list) {
        setUploads(list)
      }
    })

    s.on('host:stream_report', (rep: StreamReport) => {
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
      map.set(viewer.enrollment.trim().toUpperCase(), viewer.name)
    }
    return map
  }, [viewers])

  const sortedUploads = useMemo(
    () => [...uploads].sort((a, b) => b.uploadedAt - a.uploadedAt),
    [uploads]
  )

  const rankedViewers = useMemo(() => {
    return [...viewers]
      .sort((a, b) => {
        const focusDiff = (b.totalFocusTimeMs ?? 0) - (a.totalFocusTimeMs ?? 0)
        if (focusDiff !== 0) return focusDiff
        const pctDiff = (b.watchPercentage ?? 0) - (a.watchPercentage ?? 0)
        if (pctDiff !== 0) return pctDiff
        if (a.isViewing !== b.isViewing) return Number(b.isViewing) - Number(a.isViewing)
        if (a.isOnline !== b.isOnline) return Number(b.isOnline) - Number(a.isOnline)
        return a.name.localeCompare(b.name)
      })
      .map((viewer, index) => ({ viewer, rank: index + 1 }))
  }, [viewers])

  const filteredRankedViewers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    if (!query) return rankedViewers
    return rankedViewers.filter(
      ({ viewer }) =>
        viewer.name.toLowerCase().includes(query) ||
        viewer.enrollment.toLowerCase().includes(query)
    )
  }, [rankedViewers, searchQuery])

  const rankedReportViewers = useMemo(() => {
    const list = report?.viewers ?? []
    return [...list].sort((a, b) => {
      const timeDiff = (b.totalTimeMs ?? 0) - (a.totalTimeMs ?? 0)
      if (timeDiff !== 0) return timeDiff
      const pctDiff = (b.watchPercentage ?? 0) - (a.watchPercentage ?? 0)
      if (pctDiff !== 0) return pctDiff
      return a.name.localeCompare(b.name)
    })
  }, [report?.viewers])

  const filteredReportViewers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase()
    const withRank = rankedReportViewers.map((viewer, index) => ({ viewer, rank: index + 1 }))
    if (!query) return withRank
    return withRank.filter(
      ({ viewer }) =>
        viewer.name.toLowerCase().includes(query) ||
        viewer.enrollment.toLowerCase().includes(query)
    )
  }, [rankedReportViewers, searchQuery])

  const error = urlToken === '' ? 'Token não fornecido na URL.' : authError

  const roomMode: RoomMode =
    roomState?.config?.roomMode ?? roomState?.roomMode ?? report?.roomMode ?? 'normal'
  const isInstitutional = roomMode === 'institutional'
  const chatMode: ChatMode = roomState?.chatMode ?? 'all'
  const chatPaused = Boolean(roomState?.chatPaused)
  const activeChatPolicy: ChatPolicy = chatPaused
    ? 'off'
    : chatMode === 'direct'
      ? 'direct'
      : 'all'
  const pinnedMessage = roomState?.pinnedMessage ?? null
  const roomLocked = Boolean(roomState?.roomLocked)
  const studentUploadsEnabled = Boolean(roomState?.studentUploadsEnabled)
  const maxUploadSizeMb =
    typeof roomState?.maxUploadSizeMb === 'number' && roomState.maxUploadSizeMb > 0
      ? roomState.maxUploadSizeMb
      : 10

  const liveAttentionRate =
    typeof roomState?.attentionRate === 'number'
      ? clampPercent(roomState.attentionRate)
      : (roomState?.connectedCount ?? 0) > 0
        ? clampPercent(((roomState?.activeViewersCount ?? 0) / (roomState?.connectedCount ?? 1)) * 100)
        : 0

  const resolveReportWatchPct = (viewer: StreamReportViewer): number => {
    if (typeof viewer.watchPercentage === 'number') {
      return clampPercent(viewer.watchPercentage)
    }
    if (report && report.durationMs > 0) {
      return clampPercent((viewer.totalTimeMs / report.durationMs) * 100)
    }
    return 0
  }

  const reportAttentionRate = !report
    ? 0
    : typeof report.attentionRate === 'number'
      ? clampPercent(report.attentionRate)
      : report.durationMs > 0 && rankedReportViewers.length > 0
        ? clampPercent((report.averageTimeMs / report.durationMs) * 100)
        : 0

  const handleToggleRoomLocked = () => {
    socketRef.current?.emit('host:set_room_locked', { locked: !roomState?.roomLocked })
  }

  const handleKickViewer = (viewer: ViewerPresence) => {
    socketRef.current?.emit('host:kick_viewer', {
      enrollment: viewer.enrollment,
      socketId: viewer.socketId,
    })
  }

  const handleLowerHand = (enrollment: string) => {
    socketRef.current?.emit('hand:lower', { enrollment })
  }

  const handleLowerAllHands = () => {
    socketRef.current?.emit('hand:lower_all')
  }

  const handleSelectChatPolicy = (policy: ChatPolicy) => {
    const socket = socketRef.current
    if (!socket) return

    if (policy === 'off') {
      if (!chatPaused) {
        socket.emit('chat:set_paused', true)
      }
      return
    }

    if (chatPaused) {
      socket.emit('chat:set_paused', false)
    }
    if (chatMode !== policy) {
      socket.emit('chat:set_mode', policy)
    }
  }

  const handleToggleStudentUploads = () => {
    socketRef.current?.emit('host:set_student_uploads_enabled', {
      enabled: !studentUploadsEnabled,
    })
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

  const handleDownloadTxtReport = () => {
    if (!report) return
    const text = [
      'RELATÓRIO DE TRANSMISSÃO - VIEWSYNC',
      '===================================',
      `Duração Total: ${formatMs(report.durationMs)}`,
      `Tempo Médio Assistido: ${formatMs(report.averageTimeMs)}`,
      `Taxa de Atenção da Turma: ${reportAttentionRate}%`,
      `Total de Alunos Únicos: ${report.totalUniqueCount ?? rankedReportViewers.length}`,
      '',
      'DESTAQUES:',
      `- Maior tempo: ${report.maxViewer ? `${report.maxViewer.name} (${formatMs(report.maxViewer.totalTimeMs)})` : 'Nenhum'}`,
      `- Menor tempo: ${report.minViewer ? `${report.minViewer.name} (${formatMs(report.minViewer.totalTimeMs)})` : 'Nenhum'}`,
      '',
      'RANKING COMPLETO DE PRESENÇA:',
      ...rankedReportViewers.map((v, idx) => {
        const pct = resolveReportWatchPct(v)
        const firstJoin = formatTimeWithSeconds(v.firstJoinedAt)
        const lastLeft = v.lastLeftAt ? formatTimeWithSeconds(v.lastLeftAt) : 'Até o fim'
        return `#${idx + 1} | ${v.enrollment} - ${v.name} | Focado: ${formatMs(v.totalTimeMs)} (${pct}%) | 1ª entrada: ${firstJoin} | Última saída: ${lastLeft} | Saídas da tela: ${v.focusLossCount ?? 0} (${formatMs(v.awayTimeMs ?? 0)} ausente) | Reconexões: ${v.reconnectCount ?? 0}`
      }),
    ].join('\n')

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    triggerBlobDownload(blob, 'Relatorio_Aula_ViewSync.txt')
  }

  const handleDownloadCsvReport = () => {
    if (!report) return
    const headers = [
      'Posição',
      isInstitutional ? 'Matrícula' : 'Identificador',
      'Nome',
      'Tempo Focado',
      'Assistido (%)',
      '1ª Entrada',
      'Última Saída',
      'Saídas da Tela',
      'Tempo Ausente',
      'Reconexões',
      'Interações',
    ]

    const rows = rankedReportViewers.map((v, idx) => [
      `#${idx + 1}`,
      v.enrollment,
      v.name,
      formatMs(v.totalTimeMs),
      `${resolveReportWatchPct(v)}%`,
      formatTimeWithSeconds(v.firstJoinedAt),
      v.lastLeftAt ? formatTimeWithSeconds(v.lastLeftAt) : 'Até o fim',
      v.focusLossCount ?? 0,
      formatMs(v.awayTimeMs ?? 0),
      v.reconnectCount ?? 0,
      v.interactionsCount ?? 0,
    ])

    const csvLines = [
      headers.map(escapeCsvCell).join(';'),
      ...rows.map((row) => row.map(escapeCsvCell).join(';')),
    ].join('\r\n')

    const blob = new Blob(['\uFEFF' + csvLines], { type: 'text/csv;charset=utf-8;' })
    triggerBlobDownload(blob, 'Relatorio_Aula_ViewSync.csv')
  }

  if (error && !report) {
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

  const effectiveRecipient = replyRecipient
  const activeRecipientName =
    effectiveRecipient !== 'all'
      ? viewerNameByEnrollment.get(effectiveRecipient) ??
        viewerNameByEnrollment.get(effectiveRecipient.trim().toUpperCase()) ??
        effectiveRecipient
      : null

  const searchPlaceholder = isInstitutional
    ? 'Buscar aluno por nome ou matrícula...'
    : 'Buscar aluno por nome ou ID...'

  return (
    <div className="relative min-h-[100dvh] bg-vs-surface-dim text-vs-text-primary">
      {/* Luzes sutis M3 no fundo */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-vs-primary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-vs-primary-container/15 rounded-full blur-3xl" />
      </div>

      <div className="relative z-10 max-w-3xl mx-auto px-4 py-5 sm:px-6 sm:py-8 space-y-5 animate-fade-in">
        {/* Cabeçalho M3 */}
        <header className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-card">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-vs-primary/15 border border-vs-primary/25 flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5 text-vs-primary" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold text-white tracking-tight truncate">
                  Painel do Professor
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-white/5 border border-white/10 text-[10px] font-semibold text-vs-text-secondary">
                  {isInstitutional ? 'Modo Institucional' : 'Modo Padrão'}
                </span>
                {!report && roomLocked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-vs-danger/15 border border-vs-danger/30 text-[10px] font-semibold text-vs-danger">
                    <Lock className="w-2.5 h-2.5" />
                    Sala Trancada
                  </span>
                )}
              </div>
              <p className="text-xs text-vs-text-secondary truncate">
                {report ? 'Sessão encerrada • Relatório final' : 'Monitoramento remoto em tempo real'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {!report && (
              <button
                type="button"
                onClick={handleToggleRoomLocked}
                disabled={!isSocketConnected}
                title={roomLocked ? 'Destrancar sala para permitir novas entradas' : 'Trancar sala para impedir novas entradas'}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border text-xs font-semibold transition-all cursor-pointer active:scale-95 disabled:opacity-40 disabled:pointer-events-none ${
                  roomLocked
                    ? 'bg-vs-danger/15 hover:bg-vs-danger/25 border-vs-danger/35 text-vs-danger'
                    : 'bg-white/5 hover:bg-white/10 border-white/15 text-vs-text-primary'
                }`}
              >
                {roomLocked ? (
                  <>
                    <LockOpen className="w-3.5 h-3.5" />
                    <span>Destrancar Sala</span>
                  </>
                ) : (
                  <>
                    <Lock className="w-3.5 h-3.5" />
                    <span>Trancar Sala</span>
                  </>
                )}
              </button>
            )}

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

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCsvReport}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#46d378] text-black text-xs font-semibold hover:brightness-110 active:scale-95 transition-all cursor-pointer shadow-md shadow-[#46d378]/20"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Baixar .CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadTxtReport}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-vs-primary text-vs-on-primary text-xs font-semibold hover:brightness-110 active:scale-95 transition-all cursor-pointer shadow-md shadow-vs-primary/20"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Baixar .TXT</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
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
                    <Activity className="w-3.5 h-3.5 text-[#f9ab00]" />
                    <span>Taxa de Atenção</span>
                  </div>
                  <p className="text-xl font-bold text-white tabular-nums">
                    {reportAttentionRate}%
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-vs-surface-container border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-vs-text-secondary">
                    <Users className="w-3.5 h-3.5 text-vs-primary" />
                    <span>Total de Alunos</span>
                  </div>
                  <p className="text-xl font-bold text-white tabular-nums">
                    {report.totalUniqueCount ?? rankedReportViewers.length}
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
                        {formatMs(report.maxViewer.totalTimeMs)} ({resolveReportWatchPct(report.maxViewer)}%)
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
                        {formatMs(report.minViewer.totalTimeMs)} ({resolveReportWatchPct(report.minViewer)}%)
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Ranking Completo Final */}
            <section className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#f9ab00]" />
                  <h3 className="text-sm font-semibold text-white">Ranking Completo</h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-vs-surface-container text-xs font-medium text-vs-text-secondary tabular-nums">
                  {filteredReportViewers.length}
                  {searchQuery.trim() ? ` / ${rankedReportViewers.length}` : ''}
                </span>
              </div>

              {rankedReportViewers.length > 0 && (
                <StudentSearchBar
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder={searchPlaceholder}
                />
              )}

              {rankedReportViewers.length === 0 ? (
                <div className="py-8 text-center text-sm text-vs-text-secondary">
                  Nenhum aluno contabilizado nesta transmissão.
                </div>
              ) : filteredReportViewers.length === 0 ? (
                <EmptySearchState query={searchQuery} onClear={() => setSearchQuery('')} />
              ) : (
                <div className="space-y-2.5">
                  {filteredReportViewers.map(({ viewer: v, rank }) => {
                    const watchPct = resolveReportWatchPct(v)
                    return (
                      <div
                        key={`${v.enrollment}-${v.name}`}
                        className="p-3.5 rounded-2xl bg-vs-surface-container border border-white/5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-full border text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeStyle(rank)}`}
                            >
                              #{rank}
                            </span>
                            <div className="w-9 h-9 rounded-full bg-vs-surface-container-high border border-white/10 flex items-center justify-center text-xs font-bold text-vs-primary shrink-0">
                              {getInitials(v.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-white truncate">{v.name}</p>
                              <p className="text-xs font-mono text-vs-text-secondary truncate">
                                {formatViewerIdentifier(v.enrollment, roomMode)}
                              </p>
                            </div>
                          </div>

                          <span className="px-3 py-1 rounded-full bg-vs-primary/15 border border-vs-primary/25 text-xs font-mono font-semibold text-vs-primary shrink-0 tabular-nums">
                            {formatMs(v.totalTimeMs)} • {watchPct}%
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-vs-text-secondary">
                            <span>Porcentagem assistida</span>
                            <span className="font-mono font-semibold text-white tabular-nums">
                              {watchPct}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${getProgressBarColor(watchPct)}`}
                              style={{ width: `${watchPct}%` }}
                            />
                          </div>
                        </div>

                        <StudentMetricsGrid
                          firstJoinedAt={v.firstJoinedAt}
                          lastLeftAt={v.lastLeftAt}
                          showLastLeft
                          focusLossCount={v.focusLossCount}
                          awayTimeMs={v.awayTimeMs}
                          reconnectCount={v.reconnectCount}
                          interactionsCount={v.interactionsCount}
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </section>

            {sortedUploads.length > 0 && (
              <section className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3 shadow-card">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <FolderUp className="w-4 h-4 text-vs-primary" />
                    <h3 className="text-sm font-semibold text-white">Entregas Recebidas na Aula</h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-vs-surface-container text-xs font-medium text-vs-text-secondary tabular-nums">
                    {sortedUploads.length}
                  </span>
                </div>

                <div className="space-y-2">
                  {sortedUploads.map((upload) => (
                    <StudentUploadRow key={upload.id} upload={upload} roomMode={roomMode} />
                  ))}
                </div>
              </section>
            )}
          </div>
        ) : (
          <div className="space-y-5">
            {/* Indicadores ao vivo */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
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

              <div className="col-span-2 sm:col-span-1 bg-vs-surface-container-low rounded-3xl border border-[#f9ab00]/25 p-4 sm:p-5 flex flex-col gap-3 shadow-card">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-[#f9ab00]/15 border border-[#f9ab00]/25 flex items-center justify-center">
                    <Activity className="w-5 h-5 text-[#f9ab00]" />
                  </div>
                  <span className="text-xs font-medium text-vs-text-secondary">Taxa de Atenção</span>
                </div>
                <div className="space-y-2">
                  <span className="text-3xl sm:text-4xl font-bold text-white tabular-nums block">
                    {liveAttentionRate}%
                  </span>
                  <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${getProgressBarColor(liveAttentionRate)}`}
                      style={{ width: `${liveAttentionRate}%` }}
                    />
                  </div>
                </div>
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
                            {formatViewerIdentifier(student.enrollment, roomMode)}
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
                  {/* Controle unificado de Chat: Desativado / Só Professor / Todos */}
                  <div
                    role="group"
                    aria-label="Modo de envio do chat"
                    className="flex flex-wrap items-center gap-1 bg-black/40 p-1 rounded-full border border-white/10"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectChatPolicy('off')}
                      disabled={!isSocketConnected}
                      aria-pressed={activeChatPolicy === 'off'}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                        activeChatPolicy === 'off'
                          ? 'bg-vs-danger/20 text-vs-danger border border-vs-danger/35 shadow-sm'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      <MessageSquareOff className="w-3 h-3" />
                      <span>Desativado</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectChatPolicy('direct')}
                      disabled={!isSocketConnected}
                      aria-pressed={activeChatPolicy === 'direct'}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                        activeChatPolicy === 'direct'
                          ? 'bg-[#f9ab00] text-black shadow-sm'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      <Lock className="w-3 h-3" />
                      <span>Só Professor</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectChatPolicy('all')}
                      disabled={!isSocketConnected}
                      aria-pressed={activeChatPolicy === 'all'}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-all cursor-pointer disabled:opacity-40 disabled:pointer-events-none ${
                        activeChatPolicy === 'all'
                          ? 'bg-vs-primary text-vs-on-primary shadow-sm'
                          : 'text-white/60 hover:text-white'
                      }`}
                    >
                      <Globe className="w-3 h-3" />
                      <span>Todos</span>
                    </button>
                  </div>
                </div>
              </div>

              {chatPaused && (
                <div className="mx-4 mt-3 px-3.5 py-2 rounded-2xl bg-vs-danger/10 border border-vs-danger/25 flex items-center gap-2 text-[11px] font-medium text-vs-danger">
                  <MessageSquareOff className="w-3.5 h-3.5 shrink-0" />
                  <span>Chat desativado para os alunos. Você ainda pode enviar avisos abaixo.</span>
                </div>
              )}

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
                        : viewerNameByEnrollment.get(msg.recipient) ??
                          viewerNameByEnrollment.get(msg.recipient.trim().toUpperCase()) ??
                          msg.recipient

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
                              onClick={() => {
                                const canonical =
                                  viewers.find(
                                    (v) =>
                                      v.enrollment.trim().toUpperCase() ===
                                      msg.senderId.trim().toUpperCase()
                                  )?.enrollment ?? msg.senderId
                                setReplyRecipient(canonical)
                              }}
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
                          {v.name} ({formatViewerIdentifier(v.enrollment, roomMode)})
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

            {/* Entregas dos Alunos */}
            <section className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3.5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 ${
                      studentUploadsEnabled
                        ? 'bg-vs-live/15 border-vs-live/30 text-vs-live'
                        : 'bg-white/5 border-white/10 text-vs-text-secondary'
                    }`}
                  >
                    <FolderUp className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-white truncate">
                        Entregas dos Alunos
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-vs-surface-container text-[11px] font-semibold text-vs-text-secondary tabular-nums">
                        {sortedUploads.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-vs-text-secondary truncate">
                      {studentUploadsEnabled
                        ? `Recebimento ativo • Máx. ${maxUploadSizeMb} MB por arquivo`
                        : 'Recebimento de atividades desativado'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`text-[11px] font-semibold ${
                      studentUploadsEnabled ? 'text-vs-live' : 'text-vs-text-secondary'
                    }`}
                  >
                    {studentUploadsEnabled ? 'Ativado' : 'Desativado'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={studentUploadsEnabled}
                    aria-label="Alternar recebimento de entregas dos alunos"
                    disabled={!isSocketConnected}
                    onClick={handleToggleStudentUploads}
                    className={`w-11 h-6 rounded-full p-0.5 transition-all cursor-pointer flex items-center disabled:opacity-40 disabled:pointer-events-none ${
                      studentUploadsEnabled
                        ? 'bg-[#46d378] justify-end'
                        : 'bg-white/15 justify-start'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full shadow-sm transition-transform ${
                        studentUploadsEnabled ? 'bg-[#052e16]' : 'bg-white'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {sortedUploads.length === 0 ? (
                <div className="py-6 px-4 rounded-2xl bg-vs-surface-container/60 border border-white/5 text-center space-y-1">
                  <p className="text-xs font-medium text-white/75">
                    Nenhuma entrega recebida ainda
                  </p>
                  <p className="text-[11px] text-white/40 max-w-sm mx-auto leading-relaxed">
                    {studentUploadsEnabled
                      ? 'Os arquivos enviados pelos alunos pela aba Materiais e Arquivos aparecerão aqui em tempo real.'
                      : 'Ative a chave acima para liberar o envio de atividades pelos alunos.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2 max-h-72 overflow-y-auto pr-0.5">
                  {sortedUploads.map((upload) => (
                    <StudentUploadRow
                      key={upload.id}
                      upload={upload}
                      roomMode={roomMode}
                      showBadge
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Ranking de Alunos em Tempo Real */}
            <section className="bg-vs-surface-container-low rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#f9ab00]" />
                  <h3 className="text-sm font-semibold text-white">Ranking de Alunos</h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-vs-surface-container text-xs font-medium text-vs-text-secondary tabular-nums">
                  {filteredRankedViewers.length}
                  {searchQuery.trim()
                    ? ` / ${roomState?.totalUniqueCount ?? viewers.length}`
                    : ` (${roomState?.totalUniqueCount ?? viewers.length})`}
                </span>
              </div>

              {viewers.length > 0 && (
                <StudentSearchBar
                  value={searchQuery}
                  onChange={setSearchQuery}
                  placeholder={searchPlaceholder}
                />
              )}

              {viewers.length === 0 ? (
                <div className="py-8 flex flex-col items-center justify-center text-center gap-2 text-vs-text-secondary">
                  <Users className="w-8 h-8 text-white/20" />
                  <p className="text-sm font-medium text-white/70">Nenhum aluno registrado</p>
                  <p className="text-xs text-white/40 max-w-xs">
                    Os alunos que entrarem na transmissão aparecerão aqui com status e ranking em tempo real.
                  </p>
                </div>
              ) : filteredRankedViewers.length === 0 ? (
                <EmptySearchState query={searchQuery} onClear={() => setSearchQuery('')} />
              ) : (
                <div className="space-y-2.5">
                  {filteredRankedViewers.map(({ viewer: v, rank }) => {
                    const watchPct = clampPercent(v.watchPercentage)
                    const focusTimeMs = v.totalFocusTimeMs ?? 0
                    return (
                      <div
                        key={`${v.enrollment}-${v.name}`}
                        className="p-3.5 rounded-2xl bg-vs-surface-container border border-white/5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <span
                              className={`w-7 h-7 rounded-full border text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeStyle(rank)}`}
                            >
                              #{rank}
                            </span>
                            <div className="w-9 h-9 rounded-full bg-vs-surface-container-high border border-white/10 flex items-center justify-center text-xs font-bold text-vs-primary shrink-0">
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
                                {formatViewerIdentifier(v.enrollment, roomMode)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {v.isViewing ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#46d378]/15 text-[#46d378] border border-[#46d378]/30">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#46d378] animate-pulse" />
                                Assistindo
                              </span>
                            ) : v.isOnline ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#f9ab00]/15 text-[#f9ab00] border border-[#f9ab00]/30">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#f9ab00]" />
                                Fora da tela
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-white/5 text-vs-text-secondary border border-white/10">
                                <span className="w-1.5 h-1.5 rounded-full bg-vs-text-secondary" />
                                Desconectado
                              </span>
                            )}

                            {v.isOnline && (
                              <button
                                type="button"
                                onClick={() => handleKickViewer(v)}
                                title={`Remover ${v.name} da sala`}
                                aria-label={`Remover ${v.name}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-vs-danger/15 hover:bg-vs-danger/30 border border-vs-danger/30 text-[11px] font-semibold text-vs-danger hover:text-white transition-colors cursor-pointer active:scale-95"
                              >
                                <UserX className="w-3 h-3" />
                                <span>Remover</span>
                              </button>
                            )}
                          </div>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between gap-2 text-[11px] text-vs-text-secondary">
                            <span>
                              Tempo focado:{' '}
                              <strong className="font-mono text-white tabular-nums">
                                {formatMs(focusTimeMs)}
                              </strong>
                            </span>
                            <span className="font-mono font-semibold text-white tabular-nums">
                              {watchPct}%
                            </span>
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-white/10 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all duration-300 ${getProgressBarColor(watchPct)}`}
                              style={{ width: `${watchPct}%` }}
                            />
                          </div>
                        </div>

                        <StudentMetricsGrid
                          firstJoinedAt={v.firstJoinedAt}
                          focusLossCount={v.focusLossCount}
                          awayTimeMs={v.awayTimeMs}
                          reconnectCount={v.reconnectCount}
                          interactionsCount={v.interactionsCount}
                        />
                      </div>
                    )
                  })}
                </div>
              )}
            </section>
          </div>
        )}
      </div>
    </div>
  )
}
