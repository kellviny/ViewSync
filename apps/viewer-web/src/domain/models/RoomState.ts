export type RoomMode = 'normal' | 'institutional'
export type ChatMode = 'all' | 'direct'

export type ChatMessage = {
  id: string
  senderId: string
  senderName: string
  senderRole: 'host' | 'student'
  recipient: 'all' | 'host' | string
  text: string
  timestamp: number
  isPinned?: boolean
}

export type SharedFile = {
  id: string
  name: string
  size: number
  mimeType: string
  addedAt: number
  downloadCount: number
}

export type ViewerPresence = {
  socketId?: string
  enrollment: string
  name: string
  isViewing: boolean
  isOnline: boolean
  handRaisedAt?: number | null
  reconnectCount?: number
  firstJoinedAt?: number
  lastLeftAt?: number | null
  totalFocusTimeMs?: number
  watchPercentage?: number
  focusLossCount?: number
  awayTimeMs?: number
  interactionsCount?: number
}

export type RoomState = {
  isStreaming: boolean
  connectedCount: number
  activeViewersCount: number
  totalUniqueCount?: number
  attentionRate?: number
  roomLocked?: boolean
  streamStartedAt?: number | null
  roomMode?: RoomMode
  chatMode?: ChatMode
  chatPaused?: boolean
  filesEnabled?: boolean
  pinnedMessage?: ChatMessage | null
  config?: {
    hasPassword?: boolean
    producerId?: string
    roomMode?: RoomMode
  } | null
  hostId?: string | null
  viewers?: ViewerPresence[]
}

export type StreamReportViewer = {
  enrollment: string
  name: string
  firstJoinedAt?: number
  lastLeftAt?: number | null
  totalTimeMs: number
  watchPercentage?: number
  focusLossCount?: number
  awayTimeMs?: number
  reconnectCount?: number
  interactionsCount?: number
}

export type StreamReport = {
  startedAt?: number
  endedAt?: number
  durationMs: number
  averageTimeMs: number
  attentionRate?: number
  totalUniqueCount?: number
  roomMode?: RoomMode
  minViewer?: StreamReportViewer | null
  maxViewer?: StreamReportViewer | null
  viewers?: StreamReportViewer[]
}
