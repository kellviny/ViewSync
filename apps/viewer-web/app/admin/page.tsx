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
  if (pct >= 70) return 'bg-[#81c995]'
  if (pct >= 40) return 'bg-[#fdd663]'
  return 'bg-[#ea4335]'
}

const getRankBadgeStyle = (rank: number): string => {
  if (rank === 1) return 'bg-[#332b14] text-[#fdd663]'
  if (rank === 2) return 'bg-[#303134] text-[#e3e3e3]'
  if (rank === 3) return 'bg-[#2c2520] text-[#e6b89c]'
  return 'bg-[#28292c] text-[#9aa0a6]'
}

const getInitials = (name: string): string => {
  const trimmed = name.trim()
  if (!trimmed) return 'PA'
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
  placeholder = 'Buscar participante por nome ou matrícula...',
}: StudentSearchBarProps) => (
  <div className="relative">
    <Search className="w-4 h-4 text-[#9aa0a6] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      placeholder={placeholder}
      aria-label={placeholder}
      className="w-full pl-10 pr-9 py-2 rounded-full bg-[#28292c] border border-white/10 text-xs text-[#e3e3e3] placeholder-[#9aa0a6]/60 focus:border-[#a8c7fa] focus:bg-[#303134] transition-colors outline-none"
    />
    {value && (
      <button
        type="button"
        onClick={() => onChange('')}
        aria-label="Limpar busca"
        className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 rounded-full text-[#9aa0a6] hover:text-[#e3e3e3] cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>
    )}
  </div>
)

const EmptySearchState = ({ query, onClear }: { query: string; onClear: () => void }) => (
  <div className="py-8 text-center text-xs text-[#9aa0a6] space-y-2">
    <p>Nenhum participante encontrado para &ldquo;{query.trim()}&rdquo;.</p>
    <button
      type="button"
      onClick={onClear}
      className="px-3 py-1 rounded-full bg-[#28292c] hover:bg-[#35373b] text-[#e3e3e3] font-medium cursor-pointer"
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
    <div className="px-2.5 py-1.5 rounded-xl bg-[#18191c] border border-white/5">
      <span className="text-[#9aa0a6] block text-[10px]">1ª entrada</span>
      <span className="font-mono text-[#e3e3e3] font-medium tabular-nums">
        {formatTimeWithSeconds(firstJoinedAt)}
      </span>
    </div>

    <div className="px-2.5 py-1.5 rounded-xl bg-[#18191c] border border-white/5">
      <span className="text-[#9aa0a6] block text-[10px]">Saídas da tela</span>
      <span className="font-mono text-[#e3e3e3] font-medium tabular-nums">
        {focusLossCount} ({formatMs(awayTimeMs)})
      </span>
    </div>

    <div className="px-2.5 py-1.5 rounded-xl bg-[#18191c] border border-white/5 col-span-2 sm:col-span-1">
      <span className="text-[#9aa0a6] block text-[10px]">
        {showLastLeft ? 'Última saída • Reconexões' : 'Reconexões'}
      </span>
      <span className="font-mono text-[#e3e3e3] font-medium tabular-nums">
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
  <div className="p-3 rounded-2xl bg-[#28292c] border border-white/10 flex items-center justify-between gap-3 animate-fade-in">
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-9 h-9 rounded-xl bg-[#1b3a24] flex items-center justify-center text-[#81c995] shrink-0">
        <FileCheck className="w-4 h-4" />
      </div>
      <div className="min-w-0">
        <p className="text-xs font-semibold text-[#e3e3e3] truncate" title={upload.fileName}>
          {upload.fileName}
        </p>
        <p className="text-[11px] text-[#9aa0a6] truncate">
          {upload.studentName} •{' '}
          <span className="font-mono">
            {formatViewerIdentifier(upload.enrollment, roomMode)}
          </span>
        </p>
      </div>
    </div>

    <div className="flex items-center gap-2.5 shrink-0">
      <div className="text-right text-[11px] font-mono text-[#9aa0a6] tabular-nums">
        <span className="block text-[#e3e3e3] font-semibold">{formatFileSize(upload.size)}</span>
        <span>{formatTimeWithSeconds(upload.uploadedAt)}</span>
      </div>
      {showBadge && (
        <span className="hidden sm:inline-flex items-center px-2 py-0.5 rounded-full bg-[#1b3a24] text-[10px] font-semibold text-[#81c995]">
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
      `Taxa de Atenção da Sala: ${reportAttentionRate}%`,
      `Total de Participantes Únicos: ${report.totalUniqueCount ?? rankedReportViewers.length}`,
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
    triggerBlobDownload(blob, 'Relatorio_Sessao_ViewSync.txt')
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
    triggerBlobDownload(blob, 'Relatorio_Sessao_ViewSync.csv')
  }

  if (error && !report) {
    return (
      <div className="min-h-[100dvh] bg-[#131314] text-[#e3e3e3] flex items-center justify-center p-4">
        <div className="w-full max-w-sm bg-[#1e1f22] rounded-3xl border border-white/10 p-7 text-center shadow-2xl space-y-4 animate-scale-in">
          <div className="w-14 h-14 mx-auto rounded-2xl bg-[#3c1e1e] text-[#f2b8b5] flex items-center justify-center">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <div className="space-y-1.5">
            <h1 className="text-lg font-bold text-[#e3e3e3] tracking-tight">Acesso Negado</h1>
            <p className="text-sm text-[#9aa0a6] leading-relaxed">{error}</p>
          </div>
          <p className="text-xs text-[#9aa0a6] pt-2 border-t border-white/10">
            Escaneie novamente o QR Code exibido no aplicativo do anfitrião.
          </p>
        </div>
      </div>
    )
  }

  if (!roomState && !report) {
    return (
      <div className="min-h-[100dvh] bg-[#131314] text-[#e3e3e3] flex items-center justify-center p-4">
        <div className="bg-[#1e1f22] rounded-3xl border border-white/10 px-8 py-7 flex flex-col items-center gap-4 shadow-xl animate-fade-in">
          <div className="w-9 h-9 border-[3px] border-[#a8c7fa] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-[#9aa0a6]">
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
    ? 'Buscar participante por nome ou matrícula...'
    : 'Buscar participante por nome ou ID...'

  return (
    <div className="relative min-h-[100dvh] bg-[#131314] text-[#e3e3e3]">
      <div className="relative z-10 max-w-3xl mx-auto px-4 py-5 sm:px-6 sm:py-8 space-y-5 animate-fade-in">
        {/* Cabeçalho M3 */}
        <header className="bg-[#1e1f22] rounded-3xl border border-white/10 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3 shadow-card">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-11 h-11 rounded-2xl bg-[#004a77] text-[#c2e7ff] flex items-center justify-center shrink-0">
              <Shield className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-base sm:text-lg font-bold text-[#e3e3e3] tracking-tight truncate">
                  Painel do Anfitrião
                </h1>
                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full bg-[#28292c] border border-white/10 text-[10px] font-semibold text-[#9aa0a6]">
                  {isInstitutional ? 'Modo Institucional' : 'Modo Padrão'}
                </span>
                {!report && roomLocked && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#3c1e1e] text-[10px] font-semibold text-[#f2b8b5]">
                    <Lock className="w-2.5 h-2.5" />
                    Sala Trancada
                  </span>
                )}
              </div>
              <p className="text-xs text-[#9aa0a6] truncate">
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
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer active:scale-95 disabled:opacity-40 disabled:pointer-events-none ${
                  roomLocked
                    ? 'bg-[#ea4335] hover:bg-[#d93025] text-white'
                    : 'bg-[#28292c] hover:bg-[#35373b] border border-white/10 text-[#e3e3e3]'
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
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#3c1e1e] text-[11px] font-medium text-[#f2b8b5]"
                title="Conexão perdida com o transmissor"
              >
                <WifiOff className="w-3 h-3" />
                <span className="hidden sm:inline">Offline</span>
              </span>
            )}

            {report ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#28292c] text-xs font-medium text-[#9aa0a6]">
                <span className="w-2 h-2 rounded-full bg-[#9aa0a6]" />
                Encerrada
              </span>
            ) : roomState?.isStreaming ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#1b3a24] text-xs font-semibold text-[#81c995]">
                <span className="w-2 h-2 rounded-full bg-[#81c995]" />
                AO VIVO
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#004a77] text-xs font-medium text-[#c2e7ff]">
                <span className="w-2 h-2 rounded-full bg-[#c2e7ff]" />
                Aguardando
              </span>
            )}
          </div>
        </header>

        {report ? (
          <div className="space-y-5">
            {/* Cartão de Resumo do Relatório Final */}
            <section className="bg-[#1e1f22] rounded-3xl border border-white/10 p-5 sm:p-6 space-y-5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-[#1b3a24] text-[#81c995] flex items-center justify-center">
                    <Trophy className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-[#e3e3e3]">Relatório Final</h2>
                    <p className="text-xs text-[#9aa0a6]">Resumo da sessão transmitida</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleDownloadCsvReport}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#81c995] text-[#052e16] text-xs font-semibold hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                  >
                    <FileSpreadsheet className="w-3.5 h-3.5" />
                    <span>Baixar .CSV</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleDownloadTxtReport}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#a8c7fa] text-[#062e6f] text-xs font-semibold hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                  >
                    <FileText className="w-3.5 h-3.5" />
                    <span>Baixar .TXT</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-4 rounded-2xl bg-[#28292c] border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#9aa0a6]">
                    <Clock className="w-3.5 h-3.5 text-[#a8c7fa]" />
                    <span>Duração</span>
                  </div>
                  <p className="text-xl font-bold text-[#e3e3e3] tabular-nums">
                    {formatMs(report.durationMs)}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#28292c] border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#9aa0a6]">
                    <BarChart3 className="w-3.5 h-3.5 text-[#81c995]" />
                    <span>Tempo Médio</span>
                  </div>
                  <p className="text-xl font-bold text-[#e3e3e3] tabular-nums">
                    {formatMs(report.averageTimeMs)}
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#28292c] border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#9aa0a6]">
                    <Activity className="w-3.5 h-3.5 text-[#fdd663]" />
                    <span>Taxa de Atenção</span>
                  </div>
                  <p className="text-xl font-bold text-[#e3e3e3] tabular-nums">
                    {reportAttentionRate}%
                  </p>
                </div>

                <div className="p-4 rounded-2xl bg-[#28292c] border border-white/5 space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-[#9aa0a6]">
                    <Users className="w-3.5 h-3.5 text-[#a8c7fa]" />
                    <span>Total de Participantes</span>
                  </div>
                  <p className="text-xl font-bold text-[#e3e3e3] tabular-nums">
                    {report.totalUniqueCount ?? rankedReportViewers.length}
                  </p>
                </div>
              </div>

              {(report.maxViewer || report.minViewer) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                  {report.maxViewer && (
                    <div className="p-3.5 rounded-2xl bg-[#28292c] border border-white/10">
                      <p className="text-[11px] font-medium text-[#81c995]">Maior permanência</p>
                      <p className="text-sm font-semibold text-[#e3e3e3] truncate mt-0.5">
                        {report.maxViewer.name}
                      </p>
                      <p className="text-xs font-mono text-[#9aa0a6] mt-0.5">
                        {formatMs(report.maxViewer.totalTimeMs)} ({resolveReportWatchPct(report.maxViewer)}%)
                      </p>
                    </div>
                  )}
                  {report.minViewer && (
                    <div className="p-3.5 rounded-2xl bg-[#28292c] border border-white/10">
                      <p className="text-[11px] font-medium text-[#9aa0a6]">Menor permanência</p>
                      <p className="text-sm font-semibold text-[#e3e3e3] truncate mt-0.5">
                        {report.minViewer.name}
                      </p>
                      <p className="text-xs font-mono text-[#9aa0a6] mt-0.5">
                        {formatMs(report.minViewer.totalTimeMs)} ({resolveReportWatchPct(report.minViewer)}%)
                      </p>
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Ranking Completo Final */}
            <section className="bg-[#1e1f22] rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#fdd663]" />
                  <h3 className="text-sm font-semibold text-[#e3e3e3]">Ranking Completo</h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#28292c] text-xs font-medium text-[#9aa0a6] tabular-nums">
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
                <div className="py-8 text-center text-sm text-[#9aa0a6]">
                  Nenhum participante contabilizado nesta transmissão.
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
                        className="p-3.5 rounded-2xl bg-[#28292c] border border-white/5 space-y-2.5"
                      >
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeStyle(rank)}`}
                            >
                              #{rank}
                            </span>
                            <div className="w-9 h-9 rounded-full bg-[#004a77] flex items-center justify-center text-xs font-bold text-[#c2e7ff] shrink-0">
                              {getInitials(v.name)}
                            </div>
                            <div className="min-w-0">
                              <p className="text-sm font-semibold text-[#e3e3e3] truncate">{v.name}</p>
                              <p className="text-xs font-mono text-[#9aa0a6] truncate">
                                {formatViewerIdentifier(v.enrollment, roomMode)}
                              </p>
                            </div>
                          </div>

                          <span className="px-3 py-1 rounded-full bg-[#004a77] text-xs font-mono font-semibold text-[#c2e7ff] shrink-0 tabular-nums">
                            {formatMs(v.totalTimeMs)} • {watchPct}%
                          </span>
                        </div>

                        <div className="space-y-1">
                          <div className="flex items-center justify-between text-[11px] text-[#9aa0a6]">
                            <span>Porcentagem assistida</span>
                            <span className="font-mono font-semibold text-[#e3e3e3] tabular-nums">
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
              <section className="bg-[#1e1f22] rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3 shadow-card">
                <div className="flex items-center justify-between gap-2 px-1">
                  <div className="flex items-center gap-2">
                    <FolderUp className="w-4 h-4 text-[#a8c7fa]" />
                    <h3 className="text-sm font-semibold text-[#e3e3e3]">Entregas Recebidas na Sessão</h3>
                  </div>
                  <span className="px-2.5 py-0.5 rounded-full bg-[#28292c] text-xs font-medium text-[#9aa0a6] tabular-nums">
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
              <div className="bg-[#1e1f22] rounded-3xl border border-white/10 p-4 sm:p-5 flex flex-col gap-3 shadow-card">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-[#004a77] text-[#c2e7ff] flex items-center justify-center">
                    <Radio className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-medium text-[#9aa0a6]">Na Rede</span>
                </div>
                <span className="text-3xl sm:text-4xl font-bold text-[#e3e3e3] tabular-nums">
                  {roomState?.connectedCount || 0}
                </span>
              </div>

              <div className="bg-[#1e1f22] rounded-3xl border border-white/10 p-4 sm:p-5 flex flex-col gap-3 shadow-card">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-[#1b3a24] text-[#81c995] flex items-center justify-center">
                    <Eye className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-medium text-[#9aa0a6]">Assistindo</span>
                </div>
                <span className="text-3xl sm:text-4xl font-bold text-[#e3e3e3] tabular-nums">
                  {roomState?.activeViewersCount || 0}
                </span>
              </div>

              <div className="col-span-2 sm:col-span-1 bg-[#1e1f22] rounded-3xl border border-white/10 p-4 sm:p-5 flex flex-col gap-3 shadow-card">
                <div className="flex items-center justify-between">
                  <div className="w-10 h-10 rounded-2xl bg-[#332b14] text-[#fdd663] flex items-center justify-center">
                    <Activity className="w-5 h-5" />
                  </div>
                  <span className="text-xs font-medium text-[#9aa0a6]">Taxa de Atenção</span>
                </div>
                <div className="space-y-2">
                  <span className="text-3xl sm:text-4xl font-bold text-[#e3e3e3] tabular-nums block">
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
            <section className="bg-[#1e1f22] rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <div
                    className={`w-8 h-8 rounded-xl flex items-center justify-center ${
                      handsQueue.length > 0
                        ? 'bg-[#332b14] text-[#fdd663]'
                        : 'bg-[#28292c] text-[#9aa0a6]'
                    }`}
                  >
                    <Hand className="w-4 h-4" />
                  </div>
                  <h3 className="text-sm font-semibold text-[#e3e3e3]">Fila de Mãos Levantadas</h3>
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-xs font-semibold tabular-nums ${
                      handsQueue.length > 0
                        ? 'bg-[#332b14] text-[#fdd663]'
                        : 'bg-[#28292c] text-[#9aa0a6]'
                    }`}
                  >
                    {handsQueue.length}
                  </span>
                </div>

                {handsQueue.length > 0 && (
                  <button
                    type="button"
                    onClick={handleLowerAllHands}
                    className="px-3 py-1.5 rounded-full bg-[#28292c] hover:bg-[#35373b] border border-white/10 text-xs font-semibold text-[#e3e3e3] transition-colors cursor-pointer active:scale-95"
                  >
                    Abaixar todas
                  </button>
                )}
              </div>

              {handsQueue.length === 0 ? (
                <p className="text-xs text-[#9aa0a6] px-1 py-2">
                  Nenhuma mão levantada no momento.
                </p>
              ) : (
                <div className="space-y-2">
                  {handsQueue.map((student, index) => (
                    <div
                      key={student.enrollment}
                      className="flex items-center justify-between gap-3 p-3 rounded-2xl bg-[#28292c] border border-white/10 animate-fade-in"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-7 h-7 rounded-full bg-[#332b14] text-[#fdd663] text-xs font-bold flex items-center justify-center shrink-0 tabular-nums">
                          #{index + 1}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#e3e3e3] truncate">{student.name}</p>
                          <p className="text-[11px] font-mono text-[#9aa0a6] truncate">
                            {formatViewerIdentifier(student.enrollment, roomMode)}
                            {student.handRaisedAt ? ` • ${formatTime(student.handRaisedAt)}` : ''}
                          </p>
                        </div>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleLowerHand(student.enrollment)}
                        className="px-3 py-1.5 rounded-full bg-[#332b14] hover:bg-[#44391a] text-xs font-semibold text-[#fdd663] transition-colors cursor-pointer shrink-0 active:scale-95"
                      >
                        Abaixar
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

            {/* Painel de Chat da Sala */}
            <section className="bg-[#1e1f22] rounded-3xl border border-white/10 overflow-hidden shadow-card">
              {/* Cabeçalho e Controles do Chat */}
              <div className="p-4 sm:px-5 border-b border-white/10 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-8 h-8 rounded-xl bg-[#004a77] text-[#c2e7ff] flex items-center justify-center">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="text-sm font-semibold text-[#e3e3e3]">Chat da Sala</h3>
                    <p className="text-[11px] text-[#9aa0a6]">
                      {messages.length} {messages.length === 1 ? 'mensagem' : 'mensagens'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {/* M3 Segmented Button limpo apenas com texto: Desativado / Só Anfitrião / Todos */}
                  <div
                    role="group"
                    aria-label="Modo de envio do chat"
                    className="inline-flex items-center rounded-full border border-white/15 bg-[#1e1f22] overflow-hidden divide-x divide-white/15"
                  >
                    <button
                      type="button"
                      onClick={() => handleSelectChatPolicy('off')}
                      disabled={!isSocketConnected}
                      aria-pressed={activeChatPolicy === 'off'}
                      className={`px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none ${
                        activeChatPolicy === 'off'
                          ? 'bg-[#004a77] text-[#c2e7ff]'
                          : 'text-[#9aa0a6] hover:text-[#e3e3e3] hover:bg-[#28292c]'
                      }`}
                    >
                      Desativado
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectChatPolicy('direct')}
                      disabled={!isSocketConnected}
                      aria-pressed={activeChatPolicy === 'direct'}
                      className={`px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none ${
                        activeChatPolicy === 'direct'
                          ? 'bg-[#004a77] text-[#c2e7ff]'
                          : 'text-[#9aa0a6] hover:text-[#e3e3e3] hover:bg-[#28292c]'
                      }`}
                    >
                      Só Anfitrião
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSelectChatPolicy('all')}
                      disabled={!isSocketConnected}
                      aria-pressed={activeChatPolicy === 'all'}
                      className={`px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer whitespace-nowrap disabled:opacity-40 disabled:pointer-events-none ${
                        activeChatPolicy === 'all'
                          ? 'bg-[#004a77] text-[#c2e7ff]'
                          : 'text-[#9aa0a6] hover:text-[#e3e3e3] hover:bg-[#28292c]'
                      }`}
                    >
                      Todos
                    </button>
                  </div>
                </div>
              </div>

              {chatPaused && (
                <div className="mx-4 mt-3 px-3.5 py-2 rounded-2xl bg-[#28292c] flex items-center gap-2 text-[11px] font-medium text-[#e3e3e3]">
                  <MessageSquareOff className="w-3.5 h-3.5 text-[#9aa0a6] shrink-0" />
                  <span>Chat desativado para os participantes. Você ainda pode enviar avisos abaixo.</span>
                </div>
              )}

              {/* Banner de Mensagem Fixada (Pin) */}
              {pinnedMessage && (
                <div className="mx-4 mt-3 p-3 rounded-2xl bg-[#28292c] border border-white/10 flex items-start gap-2.5">
                  <Pin className="w-4 h-4 text-[#a8c7fa] fill-[#a8c7fa] shrink-0 mt-0.5" />
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] font-semibold text-[#a8c7fa] truncate">
                        Fixado • {pinnedMessage.senderName}
                      </span>
                      <button
                        type="button"
                        onClick={() => handlePinMessage(null)}
                        title="Desfixar mensagem"
                        className="inline-flex items-center gap-1 text-[11px] text-[#9aa0a6] hover:text-[#e3e3e3] cursor-pointer shrink-0"
                      >
                        <PinOff className="w-3.5 h-3.5" />
                        <span>Desfixar</span>
                      </button>
                    </div>
                    <p className="text-xs text-[#e3e3e3] mt-0.5 break-words selectable">
                      {pinnedMessage.text}
                    </p>
                  </div>
                </div>
              )}

              {/* Lista de Mensagens */}
              <div className="p-4 max-h-80 sm:max-h-96 overflow-y-auto space-y-3">
                {messages.length === 0 ? (
                  <div className="py-8 text-center text-xs text-[#9aa0a6]">
                    Nenhuma mensagem enviada nesta sessão ainda.
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isHost = msg.senderRole === 'host'
                    const isPrivate = Boolean(msg.recipient && msg.recipient !== 'all')
                    const isPinned = pinnedMessage?.id === msg.id
                    const targetLabel =
                      msg.recipient === 'host'
                        ? 'Anfitrião'
                        : viewerNameByEnrollment.get(msg.recipient) ??
                          viewerNameByEnrollment.get(msg.recipient.trim().toUpperCase()) ??
                          msg.recipient

                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isHost ? 'items-end' : 'items-start'} animate-fade-in`}
                      >
                        <div className="flex items-center gap-1.5 mb-1 px-1 flex-wrap">
                          <span className="text-[11px] font-semibold text-[#9aa0a6]">
                            {msg.senderName}
                          </span>

                          {isPrivate && (
                            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-[#28292c] text-[#9aa0a6] text-[9px] font-semibold">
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
                              className="text-[10px] font-semibold text-[#a8c7fa] hover:underline cursor-pointer ml-1"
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
                                  ? 'text-[#a8c7fa]'
                                  : 'text-[#9aa0a6] hover:text-[#a8c7fa]'
                              }`}
                            >
                              <Pin className={`w-3 h-3 ${isPinned ? 'fill-[#a8c7fa]' : ''}`} />
                            </button>
                          )}
                        </div>

                        <div
                          className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed break-words selectable ${
                            isHost
                              ? 'bg-[#004a77] text-[#c2e7ff] rounded-tr-xs'
                              : 'bg-[#28292c] text-[#e3e3e3] rounded-tl-xs'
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
                className="p-3.5 border-t border-white/10 bg-[#18191c] space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0 flex-1">
                    <label
                      htmlFor="admin-chat-recipient"
                      className="text-[11px] font-medium text-[#9aa0a6] shrink-0"
                    >
                      Enviar para:
                    </label>
                    <select
                      id="admin-chat-recipient"
                      value={replyRecipient}
                      onChange={(e) => setReplyRecipient(e.target.value)}
                      className="flex-1 min-w-0 max-w-xs px-3 py-1.5 rounded-full bg-[#28292c] border border-white/10 text-xs text-[#e3e3e3] focus:border-[#a8c7fa] outline-none"
                    >
                      <option value="all">Todos da sala</option>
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
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#004a77] text-[11px] font-semibold text-[#c2e7ff] cursor-pointer"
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
                        : 'Escreva um aviso ou resposta para toda a sala...'
                    }
                    maxLength={1000}
                    className="w-full pl-4 pr-11 py-2.5 rounded-full bg-[#28292c] border border-white/10 text-xs text-[#e3e3e3] placeholder-[#9aa0a6]/60 focus:border-[#a8c7fa] focus:bg-[#303134] transition-colors"
                  />
                  <button
                    type="submit"
                    disabled={!chatInput.trim()}
                    title="Enviar mensagem"
                    aria-label="Enviar mensagem"
                    className="absolute right-1.5 w-7 h-7 rounded-full bg-[#a8c7fa] text-[#062e6f] flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none hover:brightness-110 active:scale-95 transition-all cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5 ml-0.5" />
                  </button>
                </div>
              </form>
            </section>

            {/* Entregas dos Participantes */}
            <section className="bg-[#1e1f22] rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3.5 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      studentUploadsEnabled
                        ? 'bg-[#1b3a24] text-[#81c995]'
                        : 'bg-[#28292c] text-[#9aa0a6]'
                    }`}
                  >
                    <FolderUp className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[#e3e3e3] truncate">
                        Entregas dos Participantes
                      </h3>
                      <span className="px-2 py-0.5 rounded-full bg-[#28292c] text-[11px] font-semibold text-[#9aa0a6] tabular-nums">
                        {sortedUploads.length}
                      </span>
                    </div>
                    <p className="text-[11px] text-[#9aa0a6] truncate">
                      {studentUploadsEnabled
                        ? `Recebimento ativo • Máx. ${maxUploadSizeMb} MB por arquivo`
                        : 'Recebimento de arquivos desativado'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span
                    className={`text-[11px] font-semibold ${
                      studentUploadsEnabled ? 'text-[#81c995]' : 'text-[#9aa0a6]'
                    }`}
                  >
                    {studentUploadsEnabled ? 'Ativado' : 'Desativado'}
                  </span>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={studentUploadsEnabled}
                    aria-label="Alternar recebimento de entregas dos participantes"
                    disabled={!isSocketConnected}
                    onClick={handleToggleStudentUploads}
                    className={`w-11 h-6 rounded-full p-0.5 transition-all cursor-pointer flex items-center disabled:opacity-40 disabled:pointer-events-none ${
                      studentUploadsEnabled
                        ? 'bg-[#81c995] justify-end'
                        : 'bg-[#28292c] justify-start'
                    }`}
                  >
                    <span
                      className={`w-5 h-5 rounded-full shadow-sm transition-transform ${
                        studentUploadsEnabled ? 'bg-[#052e16]' : 'bg-[#e3e3e3]'
                      }`}
                    />
                  </button>
                </div>
              </div>

              {sortedUploads.length === 0 ? (
                <div className="py-6 px-4 rounded-2xl bg-[#28292c] border border-white/5 text-center space-y-1">
                  <p className="text-xs font-medium text-[#e3e3e3]">
                    Nenhuma entrega recebida ainda
                  </p>
                  <p className="text-[11px] text-[#9aa0a6] max-w-sm mx-auto leading-relaxed">
                    {studentUploadsEnabled
                      ? 'Os arquivos enviados pelos participantes pela aba Materiais e Arquivos aparecerão aqui em tempo real.'
                      : 'Ative a chave acima para liberar o envio de arquivos pelos participantes.'}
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

            {/* Ranking de Participantes em Tempo Real */}
            <section className="bg-[#1e1f22] rounded-3xl border border-white/10 p-4 sm:p-5 space-y-3 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <div className="flex items-center gap-2">
                  <Trophy className="w-4 h-4 text-[#fdd663]" />
                  <h3 className="text-sm font-semibold text-[#e3e3e3]">Ranking de Participantes</h3>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-[#28292c] text-xs font-medium text-[#9aa0a6] tabular-nums">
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
                <div className="py-8 flex flex-col items-center justify-center text-center gap-2 text-[#9aa0a6]">
                  <Users className="w-8 h-8 text-white/20" />
                  <p className="text-sm font-medium text-[#e3e3e3]">Nenhum participante registrado</p>
                  <p className="text-xs text-[#9aa0a6] max-w-xs">
                    Os participantes que entrarem na transmissão aparecerão aqui com status e ranking em tempo real.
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
                        className="p-3.5 rounded-2xl bg-[#28292c] border border-white/5 space-y-2.5"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <div className="flex items-center gap-2.5 min-w-0 flex-1">
                            <span
                              className={`w-7 h-7 rounded-full text-xs font-bold flex items-center justify-center shrink-0 tabular-nums ${getRankBadgeStyle(rank)}`}
                            >
                              #{rank}
                            </span>
                            <div className="w-9 h-9 rounded-full bg-[#004a77] flex items-center justify-center text-xs font-bold text-[#c2e7ff] shrink-0">
                              {getInitials(v.name)}
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-1.5">
                                <p className="text-sm font-semibold text-[#e3e3e3] truncate">{v.name}</p>
                                {v.handRaisedAt != null && (
                                  <span
                                    className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#332b14] text-[#fdd663] text-[10px] font-semibold shrink-0"
                                    title="Mão levantada"
                                  >
                                    <Hand className="w-2.5 h-2.5" />
                                  </span>
                                )}
                              </div>
                              <p className="text-xs font-mono text-[#9aa0a6] truncate">
                                {formatViewerIdentifier(v.enrollment, roomMode)}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            {v.isViewing ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#1b3a24] text-[#81c995]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#81c995]" />
                                Assistindo
                              </span>
                            ) : v.isOnline ? (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-[#332b14] text-[#fdd663]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#fdd663]" />
                                Fora da tela
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-medium bg-[#1e1f22] text-[#9aa0a6]">
                                <span className="w-1.5 h-1.5 rounded-full bg-[#9aa0a6]" />
                                Desconectado
                              </span>
                            )}

                            {v.isOnline && (
                              <button
                                type="button"
                                onClick={() => handleKickViewer(v)}
                                title={`Remover ${v.name} da sala`}
                                aria-label={`Remover ${v.name}`}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#3c1e1e] hover:bg-[#ea4335] text-[11px] font-semibold text-[#f2b8b5] hover:text-white transition-colors cursor-pointer active:scale-95"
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
