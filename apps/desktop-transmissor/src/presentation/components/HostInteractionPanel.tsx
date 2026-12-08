import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Download,
  FileCheck2,
  FilePlus,
  FileText,
  FolderDown,
  FolderOpen,
  Hand,
  MessageSquare,
  Pin,
  PinOff,
  Send,
  ShieldCheck,
  Trash2,
  UploadCloud,
  X,
} from 'lucide-react'
import type {
  ChatMessage,
  ChatMode,
  SharedFile,
  StagedFile,
  StudentUpload,
  ViewerPresence,
} from '../../domain/models/RoomState'

interface HostInteractionPanelProps {
  viewers: ViewerPresence[]
  handQueue: ViewerPresence[]
  messages: ChatMessage[]
  pinnedMessage: ChatMessage | null
  chatMode: ChatMode
  chatPaused: boolean
  files: SharedFile[]
  filesEnabled: boolean
  stagedFiles: StagedFile[]
  uploads: StudentUpload[]
  studentUploadsEnabled: boolean
  maxUploadSizeMb: number
  onSendMessage: (text: string, recipient: 'all' | string) => void
  onPinMessage: (messageId: string | null) => void
  onClearChat: () => void
  onSetChatMode: (mode: ChatMode) => void
  onSetChatPaused: (paused: boolean) => void
  onLowerHand: (enrollment: string) => void
  onLowerAllHands: () => void
  onPickFilesToStage: () => void
  onToggleStagedFile: (filePath: string) => void
  onToggleAllStagedFiles: () => void
  onRemoveStagedFile: (filePath: string) => void
  onClearStagedFiles: () => void
  onSendSelectedStagedFiles: () => void
  onRemoveFile: (fileId: string) => void
  onSetFilesEnabled: (enabled: boolean) => void
  onSetStudentUploadsEnabled: (enabled: boolean) => void
  onOpenUploadsFolder: () => void
}

type ActiveTab = 'chat' | 'files'
type ChatControlState = 'disabled' | 'direct' | 'all'

type ChannelItem = {
  id: string
  label: string
  isOnline: boolean
  hasHistory: boolean
  unread: number
}

const formatFileSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const units = ['B', 'KB', 'MB', 'GB']
  const idx = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / Math.pow(1024, idx)
  return `${value >= 10 || idx === 0 ? Math.round(value) : value.toFixed(1)} ${units[idx]}`
}

const formatTime = (timestamp?: number | null): string => {
  if (!timestamp) return ''
  return new Date(timestamp).toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })
}

const resolveStudentChannelId = (msg: ChatMessage, viewers: ViewerPresence[]): string => {
  if (msg.recipient === 'all') return 'all'
  const rawId = msg.senderRole === 'host' ? msg.recipient : msg.senderId
  const matchedViewer = viewers.find(
    (v) => v.enrollment === rawId || (v.socketId && v.socketId === rawId)
  )
  return matchedViewer?.enrollment ?? rawId
}

export const HostInteractionPanel = ({
  viewers,
  handQueue,
  messages,
  pinnedMessage,
  chatMode,
  chatPaused,
  files,
  filesEnabled,
  stagedFiles,
  uploads,
  studentUploadsEnabled,
  maxUploadSizeMb,
  onSendMessage,
  onPinMessage,
  onClearChat,
  onSetChatMode,
  onSetChatPaused,
  onLowerHand,
  onLowerAllHands,
  onPickFilesToStage,
  onToggleStagedFile,
  onToggleAllStagedFiles,
  onRemoveStagedFile,
  onClearStagedFiles,
  onSendSelectedStagedFiles,
  onRemoveFile,
  onSetFilesEnabled,
  onSetStudentUploadsEnabled,
  onOpenUploadsFolder,
}: HostInteractionPanelProps) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat')
  const [selectedChannel, setSelectedChannel] = useState<string>('all')
  const [draftText, setDraftText] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set())
  const messagesEndRef = useRef<HTMLDivElement>(null)

  const chatControlState: ChatControlState = chatPaused
    ? 'disabled'
    : chatMode === 'direct'
      ? 'direct'
      : 'all'

  const handleSelectChatState = (nextState: ChatControlState) => {
    if (nextState === 'disabled') {
      onSetChatPaused(true)
      return
    }
    onSetChatMode(nextState)
    if (chatPaused) {
      onSetChatPaused(false)
    }
  }

  // Marca como lidas as mensagens do canal aberto quando a aba Chat está ativa
  useEffect(() => {
    if (messages.length === 0) {
      setReadIds((prev) => (prev.size > 0 ? new Set() : prev))
      setConfirmClear(false)
      return
    }

    if (activeTab !== 'chat') return

    setReadIds((prev) => {
      let changed = false
      const next = new Set(prev)
      for (const msg of messages) {
        if (
          resolveStudentChannelId(msg, viewers) === selectedChannel &&
          msg.senderRole !== 'host' &&
          !next.has(msg.id)
        ) {
          next.add(msg.id)
          changed = true
        }
      }
      return changed ? next : prev
    })
  }, [activeTab, messages, selectedChannel, viewers])

  const { channels, unreadByChannel, totalUnread } = useMemo(() => {
    const unreadMap: Record<string, number> = {}
    const directMessageCount: Record<string, number> = {}
    const knownNames: Record<string, string> = {}

    for (const msg of messages) {
      const ch = resolveStudentChannelId(msg, viewers)
      if (ch !== 'all') {
        directMessageCount[ch] = (directMessageCount[ch] ?? 0) + 1
        if (msg.senderRole === 'student' && msg.senderName) {
          knownNames[ch] = msg.senderName
        }
      }
      if (msg.senderRole !== 'host' && !readIds.has(msg.id)) {
        unreadMap[ch] = (unreadMap[ch] ?? 0) + 1
      }
    }

    const studentMap = new Map<string, ChannelItem>()
    for (const viewer of viewers) {
      studentMap.set(viewer.enrollment, {
        id: viewer.enrollment,
        label: viewer.name,
        isOnline: viewer.isOnline !== false,
        hasHistory: (directMessageCount[viewer.enrollment] ?? 0) > 0,
        unread: unreadMap[viewer.enrollment] ?? 0,
      })
    }

    for (const ch of Object.keys(directMessageCount)) {
      if (!studentMap.has(ch)) {
        studentMap.set(ch, {
          id: ch,
          label: knownNames[ch] || ch,
          isOnline: false,
          hasHistory: true,
          unread: unreadMap[ch] ?? 0,
        })
      }
    }

    const sortedStudents = Array.from(studentMap.values()).sort((a, b) => {
      if (a.unread !== b.unread) return b.unread - a.unread
      if (a.hasHistory !== b.hasHistory) return a.hasHistory ? -1 : 1
      if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1
      return a.label.localeCompare(b.label)
    })

    const allChannel: ChannelItem = {
      id: 'all',
      label: 'Todos (Sala)',
      isOnline: true,
      hasHistory: true,
      unread: unreadMap.all ?? 0,
    }

    const total = Object.values(unreadMap).reduce((sum, count) => sum + count, 0)
    return {
      channels: [allChannel, ...sortedStudents],
      unreadByChannel: unreadMap,
      totalUnread: total,
    }
  }, [messages, readIds, viewers])

  const channelMessages = useMemo(
    () => messages.filter((msg) => resolveStudentChannelId(msg, viewers) === selectedChannel),
    [messages, selectedChannel, viewers]
  )

  useEffect(() => {
    if (selectedChannel !== 'all' && !channels.some((ch) => ch.id === selectedChannel)) {
      setSelectedChannel('all')
    }
  }, [channels, selectedChannel])

  const activeChannelLabel = useMemo(
    () => channels.find((ch) => ch.id === selectedChannel)?.label ?? 'Todos (Sala)',
    [channels, selectedChannel]
  )

  useEffect(() => {
    if (activeTab === 'chat') {
      messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
    }
  }, [activeTab, channelMessages.length, selectedChannel])

  const selectedStagedCount = useMemo(
    () => stagedFiles.filter((item) => item.selected).length,
    [stagedFiles]
  )

  const sortedUploads = useMemo(
    () => [...uploads].sort((a, b) => b.uploadedAt - a.uploadedAt),
    [uploads]
  )

  const filesBadgeCount = files.length + uploads.length

  const handleSubmitMessage = (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = draftText.trim()
    if (!trimmed) return
    onSendMessage(trimmed, selectedChannel)
    setDraftText('')
  }

  return (
    <aside
      aria-label="Interação com a sala"
      className="bg-m3-surface rounded-3xl border border-m3-outline-variant/45 flex flex-col overflow-hidden h-[560px] transition-m3"
    >
      {/* ── Fila de Mãos Levantadas ─────────────────────────────── */}
      {handQueue.length > 0 && (
        <section
          aria-label="Fila de mãos levantadas"
          className="px-3.5 py-2.5 shrink-0 space-y-2 bg-m3-warning-container/75 border-b border-m3-outline-variant/40"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-m3-on-warning-container">
              <Hand className="w-3.5 h-3.5 shrink-0" />
              <span>
                {handQueue.length === 1
                  ? '1 mão levantada'
                  : `${handQueue.length} mãos levantadas`}
              </span>
            </div>

            <button
              type="button"
              onClick={onLowerAllHands}
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-m3-surface hover:bg-m3-container-high text-m3-on-warning-container m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
            >
              Abaixar todas
            </button>
          </div>

          <div className="max-h-32 overflow-y-auto space-y-1 pr-0.5">
            {handQueue.map((viewer, index) => (
              <div
                key={viewer.socketId ?? viewer.enrollment}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-m3-surface border border-m3-outline-variant/40"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full text-[10px] font-bold font-mono flex items-center justify-center shrink-0 bg-m3-warning-container text-m3-on-warning-container">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-m3-on-surface truncate">
                      {viewer.name}
                    </span>
                    <span className="block text-[10px] text-m3-on-surface-variant font-mono truncate">
                      {viewer.enrollment}
                      {viewer.handRaisedAt ? ` • ${formatTime(viewer.handRaisedAt)}` : ''}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onLowerHand(viewer.enrollment)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 bg-m3-container-high hover:bg-m3-container-highest text-m3-on-surface m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
                >
                  Abaixar
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Abas Chat / Arquivos ───────────────────────────────── */}
      <div className="px-3.5 pt-3 pb-2.5 shrink-0 border-b border-m3-outline-variant/40">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-m3-container">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold m3-shape-morph cursor-pointer ${
              activeTab === 'chat'
                ? 'rounded-[14px] bg-m3-secondary-container text-m3-on-secondary-container'
                : 'rounded-full text-m3-on-surface-variant hover:text-m3-on-surface'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat</span>
            {activeTab !== 'chat' && totalUnread > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono bg-m3-primary text-m3-on-primary">
                {totalUnread}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('files')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-3 text-xs font-semibold m3-shape-morph cursor-pointer ${
              activeTab === 'files'
                ? 'rounded-[14px] bg-m3-secondary-container text-m3-on-secondary-container'
                : 'rounded-full text-m3-on-surface-variant hover:text-m3-on-surface'
            }`}
          >
            <FolderDown className="w-3.5 h-3.5" />
            <span>Arquivos</span>
            {filesBadgeCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono ${
                  activeTab === 'files'
                    ? 'bg-m3-primary text-m3-on-primary'
                    : 'bg-m3-container-high text-m3-on-surface'
                }`}
              >
                {filesBadgeCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'chat' ? (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Controles rápidos do Chat: M3 Segmented Button + Limpar */}
          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0 border-b border-m3-outline-variant/40">
            <div
              role="group"
              aria-label="Modo do chat para os participantes"
              className="flex-1 grid grid-cols-3 p-1 rounded-full bg-m3-container"
            >
              <button
                type="button"
                onClick={() => handleSelectChatState('disabled')}
                title="Bloquear envio de mensagens pelos participantes"
                className={`flex items-center justify-center py-1.5 px-2.5 text-[11px] font-semibold m3-shape-morph cursor-pointer ${
                  chatControlState === 'disabled'
                    ? 'rounded-[14px] bg-m3-secondary-container text-m3-on-secondary-container'
                    : 'rounded-full text-m3-on-surface-variant hover:text-m3-on-surface'
                }`}
              >
                <span className="truncate">Desativado</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectChatState('direct')}
                title="Participantes enviam mensagens somente para o anfitrião"
                className={`flex items-center justify-center py-1.5 px-2.5 text-[11px] font-semibold m3-shape-morph cursor-pointer ${
                  chatControlState === 'direct'
                    ? 'rounded-[14px] bg-m3-secondary-container text-m3-on-secondary-container'
                    : 'rounded-full text-m3-on-surface-variant hover:text-m3-on-surface'
                }`}
              >
                <span className="truncate">Só Anfitrião</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectChatState('all')}
                title="Chat aberto para toda a sala"
                className={`flex items-center justify-center py-1.5 px-2.5 text-[11px] font-semibold m3-shape-morph cursor-pointer ${
                  chatControlState === 'all'
                    ? 'rounded-[14px] bg-m3-secondary-container text-m3-on-secondary-container'
                    : 'rounded-full text-m3-on-surface-variant hover:text-m3-on-surface'
                }`}
              >
                <span className="truncate">Todos</span>
              </button>
            </div>

            {confirmClear ? (
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onClearChat()
                    setConfirmClear(false)
                  }}
                  className="px-2.5 py-1 rounded-full text-[10px] font-semibold bg-m3-error-container text-m3-on-error-container m3-state-layer cursor-pointer transition-m3"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  aria-label="Cancelar limpeza do chat"
                  className="p-1 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant hover:text-m3-on-surface cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                disabled={messages.length === 0}
                onClick={() => setConfirmClear(true)}
                title="Limpar todas as mensagens do chat"
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-full text-[11px] font-medium text-m3-error bg-m3-container hover:bg-m3-container-high border border-m3-outline-variant/45 m3-state-layer transition-m3 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Trash2 className="w-3 h-3" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          {/* Seletor de conversa multicanal */}
          <div className="px-3.5 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0 border-b border-m3-outline-variant/40">
            {channels.map((ch) => {
              const isSelected = selectedChannel === ch.id
              const unread = unreadByChannel[ch.id] ?? 0
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannel(ch.id)}
                  className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 text-[11px] font-medium m3-shape-morph cursor-pointer border ${
                    isSelected
                      ? 'rounded-[14px] bg-m3-secondary-container border-transparent text-m3-on-secondary-container font-semibold'
                      : 'rounded-full bg-m3-container hover:bg-m3-container-high border-m3-outline-variant/45 text-m3-on-surface'
                  }`}
                >
                  {ch.id !== 'all' && (
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{
                        background: ch.isOnline
                          ? 'var(--m3-tertiary)'
                          : 'var(--m3-on-surface-variant)',
                      }}
                    />
                  )}
                  <span className="max-w-[115px] truncate">{ch.label}</span>
                  {unread > 0 && !isSelected && (
                    <span className="px-1.5 rounded-full text-[10px] font-bold font-mono bg-m3-primary text-m3-on-primary">
                      {unread}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Mensagem Fixada */}
          {pinnedMessage && (
            <div className="mx-3.5 mt-2.5 px-3 py-2 rounded-2xl flex items-start justify-between gap-2 shrink-0 bg-m3-container border border-m3-outline-variant/45">
              <div className="min-w-0 flex items-start gap-2">
                <Pin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-m3-primary" />
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold text-m3-primary">
                    Fixada • {pinnedMessage.senderRole === 'host' ? 'Anfitrião' : pinnedMessage.senderName}
                  </span>
                  <p className="text-xs text-m3-on-surface line-clamp-2 break-words">
                    {pinnedMessage.text}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onPinMessage(null)}
                title="Desafixar mensagem"
                aria-label="Desafixar mensagem"
                className="p-1 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant hover:text-m3-on-surface shrink-0 cursor-pointer"
              >
                <PinOff className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Banner de Chat Desativado */}
          {chatPaused && (
            <div className="mx-3.5 mt-2 px-3 py-1.5 rounded-xl text-[11px] font-medium text-center shrink-0 bg-m3-container text-m3-on-surface-variant">
              Chat desativado para envio dos participantes
            </div>
          )}

          {/* Lista de mensagens */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2">
            {channelMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2">
                <MessageSquare className="w-7 h-7 opacity-30 text-m3-primary" />
                <p className="text-xs font-medium text-m3-on-surface/80">
                  Nenhuma mensagem {selectedChannel === 'all' ? 'na sala' : `com ${activeChannelLabel}`}
                </p>
                <p className="text-[11px] text-m3-on-surface-variant">
                  {selectedChannel === 'all'
                    ? 'Mensagens enviadas para toda a sala aparecem aqui.'
                    : 'Use o campo abaixo para iniciar uma conversa privada.'}
                </p>
              </div>
            ) : (
              channelMessages.map((msg) => {
                const isHost = msg.senderRole === 'host'
                const isPinned = pinnedMessage?.id === msg.id
                return (
                  <div
                    key={msg.id}
                    className={`group rounded-2xl px-3 py-2 space-y-1 transition-m3 border ${
                      isHost
                        ? 'bg-m3-secondary-container text-m3-on-secondary-container'
                        : 'bg-m3-container text-m3-on-surface'
                    } ${isPinned ? 'border-m3-primary' : 'border-m3-outline-variant/40'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-[11px] font-semibold truncate ${
                            isHost ? 'text-m3-on-secondary-container' : 'text-m3-on-surface'
                          }`}
                        >
                          {isHost ? 'Você (Anfitrião)' : msg.senderName}
                        </span>
                        {msg.recipient !== 'all' && (
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold shrink-0 bg-m3-warning-container text-m3-on-warning-container">
                            Privado
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span
                          className={`text-[10px] font-mono ${
                            isHost
                              ? 'text-m3-on-secondary-container/75'
                              : 'text-m3-on-surface-variant'
                          }`}
                        >
                          {formatTime(msg.timestamp)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onPinMessage(isPinned ? null : msg.id)}
                          title={isPinned ? 'Desafixar mensagem' : 'Fixar mensagem'}
                          aria-label={isPinned ? 'Desafixar mensagem' : 'Fixar mensagem'}
                          className={`p-1 rounded-full hover:bg-black/10 transition-opacity cursor-pointer ${
                            isPinned
                              ? 'opacity-100 text-m3-primary'
                              : isHost
                                ? 'opacity-65 group-hover:opacity-100 text-m3-on-secondary-container'
                                : 'opacity-45 group-hover:opacity-100 text-m3-on-surface-variant'
                          }`}
                        >
                          {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>

                    <p
                      className={`text-xs leading-relaxed break-words selectable ${
                        isHost ? 'text-m3-on-secondary-container' : 'text-m3-on-surface'
                      }`}
                    >
                      {msg.text}
                    </p>
                  </div>
                )
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Campo de envio em pílula */}
          <form
            onSubmit={handleSubmitMessage}
            className="p-3 shrink-0 border-t border-m3-outline-variant/40"
          >
            <div className="flex items-center gap-1.5 pl-3.5 pr-1.5 py-1 rounded-full bg-m3-container border border-m3-outline-variant/60 focus-within:border-m3-primary transition-m3">
              <input
                type="text"
                maxLength={1000}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder={
                  selectedChannel === 'all'
                    ? 'Mensagem para todos (sala)...'
                    : `Privado para ${activeChannelLabel}...`
                }
                className="flex-1 min-w-0 bg-transparent text-xs text-m3-on-surface placeholder:text-m3-on-surface-variant/70 outline-none py-1.5"
              />
              <button
                type="submit"
                disabled={!draftText.trim()}
                aria-label="Enviar mensagem"
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-m3-primary text-m3-on-primary m3-state-layer m3-shape-morph cursor-pointer active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-3">
          {/* Duas chaves claras de controle de arquivos */}
          <div className="space-y-2">
            {/* Chave 1: Anfitrião -> Participantes */}
            <div className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 bg-m3-container border border-m3-outline-variant/40">
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-m3-on-surface">
                  Compartilhar materiais (Anfitrião → Participantes)
                </span>
                <span className="block text-[11px] text-m3-on-surface-variant">
                  {filesEnabled ? 'Downloads liberados na rede' : 'Compartilhamento pausado'}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={filesEnabled}
                aria-label="Compartilhar materiais (Anfitrião para Participantes)"
                onClick={() => onSetFilesEnabled(!filesEnabled)}
                className="w-11 h-6 rounded-full p-0.5 transition-m3 cursor-pointer shrink-0 flex items-center"
                style={{
                  background: filesEnabled
                    ? 'var(--m3-tertiary)'
                    : 'var(--m3-surface-container-highest)',
                  justifyContent: filesEnabled ? 'flex-end' : 'flex-start',
                }}
              >
                <span
                  className="w-5 h-5 rounded-full shadow-sm transition-m3"
                  style={{
                    background: filesEnabled ? 'var(--m3-surface)' : 'var(--m3-outline)',
                  }}
                />
              </button>
            </div>

            {/* Chave 2: Participantes -> Anfitrião */}
            <div className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 bg-m3-container border border-m3-outline-variant/40">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-m3-on-surface truncate">
                    Permitir entrega de arquivos (Participantes → Anfitrião)
                  </span>
                </div>
                <span className="flex items-center gap-1 text-[11px] text-m3-on-surface-variant mt-0.5">
                  <ShieldCheck className="w-3 h-3 text-m3-primary shrink-0" />
                  <span className="truncate">
                    Limite: {maxUploadSizeMb} MB • Executáveis bloqueados
                  </span>
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={studentUploadsEnabled}
                aria-label="Permitir entrega de arquivos (Participantes para Anfitrião)"
                onClick={() => onSetStudentUploadsEnabled(!studentUploadsEnabled)}
                className="w-11 h-6 rounded-full p-0.5 transition-m3 cursor-pointer shrink-0 flex items-center"
                style={{
                  background: studentUploadsEnabled
                    ? 'var(--m3-tertiary)'
                    : 'var(--m3-surface-container-highest)',
                  justifyContent: studentUploadsEnabled ? 'flex-end' : 'flex-start',
                }}
              >
                <span
                  className="w-5 h-5 rounded-full shadow-sm transition-m3"
                  style={{
                    background: studentUploadsEnabled ? 'var(--m3-surface)' : 'var(--m3-outline)',
                  }}
                />
              </button>
            </div>
          </div>

          {/* Botão Escolher arquivos + Caixa de seleção (staging) */}
          <div className="space-y-2.5">
            <button
              type="button"
              onClick={onPickFilesToStage}
              className="w-full py-2.5 px-4 rounded-full text-xs font-semibold flex items-center justify-center gap-2 bg-m3-primary text-m3-on-primary m3-state-layer m3-shape-morph cursor-pointer active:scale-[0.98]"
            >
              <FilePlus className="w-4 h-4" />
              <span>Escolher arquivos</span>
            </button>

            {stagedFiles.length > 0 && (
              <div className="rounded-2xl p-3 bg-m3-container border border-m3-outline-variant/45 space-y-2.5 animate-fade-in">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-m3-outline-variant/40">
                  <label className="flex items-center gap-2 text-xs font-semibold text-m3-on-surface cursor-pointer min-w-0">
                    <input
                      type="checkbox"
                      checked={stagedFiles.length > 0 && selectedStagedCount === stagedFiles.length}
                      onChange={onToggleAllStagedFiles}
                      className="rounded border-m3-outline accent-[var(--m3-primary)] cursor-pointer shrink-0"
                    />
                    <span className="truncate">
                      Prontos para envio ({selectedStagedCount}/{stagedFiles.length})
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={onClearStagedFiles}
                    className="text-[11px] text-m3-on-surface-variant hover:text-m3-error transition-colors cursor-pointer shrink-0"
                  >
                    Limpar
                  </button>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                  {stagedFiles.map((item) => (
                    <div
                      key={item.path}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-m3-surface border border-m3-outline-variant/40"
                    >
                      <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => onToggleStagedFile(item.path)}
                          className="rounded border-m3-outline accent-[var(--m3-primary)] cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <span
                            className="block text-xs font-medium text-m3-on-surface truncate"
                            title={item.name}
                          >
                            {item.name}
                          </span>
                          <span className="block text-[10px] font-mono text-m3-on-surface-variant">
                            {item.size > 0 ? formatFileSize(item.size) : 'Arquivo selecionado'}
                          </span>
                        </div>
                      </label>

                      <button
                        type="button"
                        onClick={() => onRemoveStagedFile(item.path)}
                        aria-label={`Remover ${item.name} da fila`}
                        title="Remover da fila"
                        className="p-1 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant hover:text-m3-error transition-colors cursor-pointer shrink-0"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  ))}
                </div>

                <button
                  type="button"
                  disabled={selectedStagedCount === 0}
                  onClick={onSendSelectedStagedFiles}
                  className="w-full py-2 px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 bg-m3-tertiary text-m3-surface m3-state-layer m3-shape-morph cursor-pointer active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar selecionados ({selectedStagedCount})</span>
                </button>
              </div>
            )}
          </div>

          {/* Lista de materiais compartilhados (Anfitrião -> Participantes) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-m3-on-surface-variant">
                Materiais enviados ({files.length})
              </span>
            </div>

            {files.length === 0 ? (
              <div className="rounded-2xl px-3.5 py-4 text-center bg-m3-container border border-m3-outline-variant/40">
                <p className="text-xs font-medium text-m3-on-surface/80">
                  Nenhum material enviado
                </p>
                <p className="text-[11px] text-m3-on-surface-variant mt-0.5">
                  Use &ldquo;Escolher arquivos&rdquo; para preparar e liberar materiais para a sala.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2.5 bg-m3-container border border-m3-outline-variant/40"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-m3-secondary-container text-m3-on-secondary-container">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span
                          className="block text-xs font-medium text-m3-on-surface truncate"
                          title={file.name}
                        >
                          {file.name}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-m3-on-surface-variant">
                          <span className="font-mono">{formatFileSize(file.size)}</span>
                          <span>•</span>
                          <span
                            className="inline-flex items-center gap-1 font-mono"
                            style={{
                              color:
                                file.downloadCount > 0
                                  ? 'var(--m3-tertiary)'
                                  : 'var(--m3-on-surface-variant)',
                            }}
                            title={`${file.downloadCount} downloads`}
                          >
                            <Download className="w-3 h-3" />
                            {file.downloadCount}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => onRemoveFile(file.id)}
                      aria-label={`Remover ${file.name}`}
                      title="Remover arquivo"
                      className="p-1.5 rounded-full hover:bg-m3-container-high transition-colors cursor-pointer shrink-0 text-m3-error"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Lista de entregas recebidas dos participantes (Participantes -> Anfitrião) */}
          <div className="space-y-2 pt-2 border-t border-m3-outline-variant/40">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-m3-on-surface-variant flex items-center gap-1.5">
                <UploadCloud className="w-3.5 h-3.5 text-m3-primary" />
                <span>Entregas dos participantes ({uploads.length})</span>
              </span>

              <button
                type="button"
                onClick={onOpenUploadsFolder}
                title="Abrir pasta onde os arquivos dos participantes são salvos"
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-m3-container-high hover:bg-m3-container-highest border border-m3-outline-variant/45 text-m3-primary m3-state-layer transition-m3 cursor-pointer shrink-0"
              >
                <FolderOpen className="w-3 h-3" />
                <span>Abrir pasta de entregas</span>
              </button>
            </div>

            {sortedUploads.length === 0 ? (
              <div className="rounded-2xl px-3.5 py-4 text-center bg-m3-container border border-m3-outline-variant/40">
                <p className="text-xs font-medium text-m3-on-surface/80">
                  Nenhuma entrega recebida ainda
                </p>
                <p className="text-[11px] text-m3-on-surface-variant mt-0.5">
                  {studentUploadsEnabled
                    ? 'Os arquivos enviados pelos participantes aparecerão aqui em tempo real.'
                    : 'Ative a opção acima para liberar o envio de arquivos pelos participantes.'}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {sortedUploads.map((upload) => (
                  <div
                    key={upload.id}
                    className="rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2.5 bg-m3-container border border-m3-outline-variant/40"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-m3-tertiary-container text-m3-on-tertiary-container">
                        <FileCheck2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span
                          className="block text-xs font-medium text-m3-on-surface truncate"
                          title={upload.fileName}
                        >
                          {upload.fileName}
                        </span>
                        <span className="block text-[11px] text-m3-on-surface-variant truncate">
                          {upload.studentName} • <span className="font-mono">{upload.enrollment}</span>
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="block text-[11px] font-mono font-medium text-m3-on-surface">
                        {formatFileSize(upload.size)}
                      </span>
                      <span className="block text-[10px] font-mono text-m3-on-surface-variant">
                        {formatTime(upload.uploadedAt)}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  )
}
