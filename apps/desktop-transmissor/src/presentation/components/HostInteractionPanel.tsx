import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Ban,
  Download,
  FileCheck2,
  FilePlus,
  FileText,
  FolderDown,
  FolderOpen,
  Globe,
  Hand,
  Lock,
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
      label: 'Todos (Turma)',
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
    () => channels.find((ch) => ch.id === selectedChannel)?.label ?? 'Todos (Turma)',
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
      aria-label="Interação com a turma"
      className="bg-[#1a1a1e] rounded-3xl border border-white/10 flex flex-col overflow-hidden h-[560px]"
    >
      {/* ── Fila de Mãos Levantadas (Faixa Âmbar) ───────────────── */}
      {handQueue.length > 0 && (
        <section
          aria-label="Fila de mãos levantadas"
          className="px-3.5 py-2.5 shrink-0 space-y-2 bg-[#f9ab00]/10 border-b border-[#f9ab00]/30"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-[#f9ab00]">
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
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#f9ab00]/20 text-[#f9ab00] transition-m3 cursor-pointer hover:brightness-110 active:scale-95"
            >
              Abaixar todas
            </button>
          </div>

          <div className="max-h-32 overflow-y-auto space-y-1 pr-0.5">
            {handQueue.map((viewer, index) => (
              <div
                key={viewer.socketId ?? viewer.enrollment}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-[#202025] border border-[#f9ab00]/25"
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full text-[10px] font-bold font-mono flex items-center justify-center shrink-0 bg-[#f9ab00]/20 text-[#f9ab00]">
                    {index + 1}
                  </span>
                  <div className="min-w-0">
                    <span className="block text-xs font-medium text-[#e3e3e3] truncate">
                      {viewer.name}
                    </span>
                    <span className="block text-[10px] text-[#9aa0a6] font-mono truncate">
                      {viewer.enrollment}
                      {viewer.handRaisedAt ? ` • ${formatTime(viewer.handRaisedAt)}` : ''}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => onLowerHand(viewer.enrollment)}
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 bg-[#2a2a30] hover:bg-white/15 text-[#e3e3e3] transition-m3 cursor-pointer active:scale-95"
                >
                  Abaixar
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Abas Chat / Arquivos ───────────────────────────────── */}
      <div className="px-3.5 pt-3 pb-2.5 shrink-0 border-b border-white/10">
        <div className="grid grid-cols-2 gap-1 p-1 rounded-full bg-[#202025] border border-white/10">
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full text-xs font-semibold transition-m3 cursor-pointer ${
              activeTab === 'chat'
                ? 'bg-[#a8c7fa] text-[#062e6f]'
                : 'text-[#9aa0a6] hover:text-[#e3e3e3]'
            }`}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat</span>
            {activeTab !== 'chat' && totalUnread > 0 && (
              <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono bg-[#a8c7fa] text-[#062e6f]">
                {totalUnread}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('files')}
            className={`flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full text-xs font-semibold transition-m3 cursor-pointer ${
              activeTab === 'files'
                ? 'bg-[#a8c7fa] text-[#062e6f]'
                : 'text-[#9aa0a6] hover:text-[#e3e3e3]'
            }`}
          >
            <FolderDown className="w-3.5 h-3.5" />
            <span>Arquivos</span>
            {filesBadgeCount > 0 && (
              <span
                className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono ${
                  activeTab === 'files'
                    ? 'bg-[#062e6f]/15 text-[#062e6f]'
                    : 'bg-[#2a2a30] text-[#e3e3e3]'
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
          {/* Controles rápidos do Chat: Seletor de 3 estados + Limpar */}
          <div className="px-3.5 py-2.5 flex items-center justify-between gap-2 shrink-0 border-b border-white/10">
            <div
              role="group"
              aria-label="Modo do chat para os alunos"
              className="flex-1 grid grid-cols-3 gap-1 p-1 rounded-xl bg-[#202025] border border-white/10"
            >
              <button
                type="button"
                onClick={() => handleSelectChatState('disabled')}
                title="Bloquear envio de mensagens pelos alunos"
                className={`flex items-center justify-center gap-1 py-1 px-2 rounded-lg text-[11px] font-semibold transition-m3 cursor-pointer ${
                  chatControlState === 'disabled'
                    ? 'bg-[#f28b82]/20 text-[#f28b82] border border-[#f28b82]/35'
                    : 'text-[#9aa0a6] hover:text-[#e3e3e3] hover:bg-[#2a2a30] border border-transparent'
                }`}
              >
                <Ban className="w-3 h-3 shrink-0" />
                <span className="truncate">Desativado</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectChatState('direct')}
                title="Alunos enviam mensagens somente para o professor"
                className={`flex items-center justify-center gap-1 py-1 px-2 rounded-lg text-[11px] font-semibold transition-m3 cursor-pointer ${
                  chatControlState === 'direct'
                    ? 'bg-[#f9ab00]/20 text-[#f9ab00] border border-[#f9ab00]/35'
                    : 'text-[#9aa0a6] hover:text-[#e3e3e3] hover:bg-[#2a2a30] border border-transparent'
                }`}
              >
                <Lock className="w-3 h-3 shrink-0" />
                <span className="truncate">Só Professor</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectChatState('all')}
                title="Chat aberto para toda a turma"
                className={`flex items-center justify-center gap-1 py-1 px-2 rounded-lg text-[11px] font-semibold transition-m3 cursor-pointer ${
                  chatControlState === 'all'
                    ? 'bg-[#a8c7fa] text-[#062e6f] border border-[#a8c7fa]'
                    : 'text-[#9aa0a6] hover:text-[#e3e3e3] hover:bg-[#2a2a30] border border-transparent'
                }`}
              >
                <Globe className="w-3 h-3 shrink-0" />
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
                  className="px-2 py-1 rounded-full text-[10px] font-semibold bg-[#f28b82]/20 text-[#f28b82] cursor-pointer transition-m3 hover:brightness-110"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  aria-label="Cancelar limpeza do chat"
                  className="p-1 rounded-full hover:bg-[#2a2a30] text-[#9aa0a6] cursor-pointer"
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
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-[11px] font-medium text-[#f28b82] bg-[#202025] hover:bg-[#2a2a30] border border-white/10 transition-m3 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              >
                <Trash2 className="w-3 h-3" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          {/* Seletor de conversa multicanal */}
          <div className="px-3.5 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0 border-b border-white/10">
            {channels.map((ch) => {
              const isSelected = selectedChannel === ch.id
              const unread = unreadByChannel[ch.id] ?? 0
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannel(ch.id)}
                  className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-m3 cursor-pointer border ${
                    isSelected
                      ? 'bg-[#a8c7fa]/20 border-[#a8c7fa]/45 text-[#a8c7fa]'
                      : 'bg-[#202025] hover:bg-[#2a2a30] border-white/10 text-[#e3e3e3]'
                  }`}
                >
                  {ch.id !== 'all' && (
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ background: ch.isOnline ? '#46d378' : '#9aa0a6' }}
                    />
                  )}
                  <span className="max-w-[115px] truncate">{ch.label}</span>
                  {unread > 0 && !isSelected && (
                    <span className="px-1.5 rounded-full text-[10px] font-bold font-mono bg-[#a8c7fa] text-[#062e6f]">
                      {unread}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Mensagem Fixada */}
          {pinnedMessage && (
            <div className="mx-3.5 mt-2.5 px-3 py-2 rounded-2xl flex items-start justify-between gap-2 shrink-0 bg-[#a8c7fa]/10 border border-[#a8c7fa]/30">
              <div className="min-w-0 flex items-start gap-2">
                <Pin className="w-3.5 h-3.5 mt-0.5 shrink-0 text-[#a8c7fa]" />
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold text-[#a8c7fa]">
                    Fixada • {pinnedMessage.senderRole === 'host' ? 'Professor' : pinnedMessage.senderName}
                  </span>
                  <p className="text-xs text-[#e3e3e3] line-clamp-2 break-words">
                    {pinnedMessage.text}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => onPinMessage(null)}
                title="Desafixar mensagem"
                aria-label="Desafixar mensagem"
                className="p-1 rounded-full hover:bg-[#2a2a30] text-[#9aa0a6] shrink-0 cursor-pointer"
              >
                <PinOff className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Banner de Chat Desativado */}
          {chatPaused && (
            <div className="mx-3.5 mt-2 px-3 py-1.5 rounded-xl text-[11px] font-medium text-center shrink-0 bg-[#f28b82]/10 border border-[#f28b82]/30 text-[#f28b82]">
              Chat desativado para envio dos alunos
            </div>
          )}

          {/* Lista de mensagens */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2">
            {channelMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2">
                <MessageSquare className="w-7 h-7 opacity-30 text-[#a8c7fa]" />
                <p className="text-xs font-medium text-[#e3e3e3]/80">
                  Nenhuma mensagem {selectedChannel === 'all' ? 'na turma' : `com ${activeChannelLabel}`}
                </p>
                <p className="text-[11px] text-[#9aa0a6]">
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
                      isHost ? 'bg-[#0842a0]/30' : 'bg-[#202025]'
                    } ${isPinned ? 'border-[#a8c7fa]/50' : 'border-white/10'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className={`text-[11px] font-semibold truncate ${
                            isHost ? 'text-[#a8c7fa]' : 'text-[#e3e3e3]'
                          }`}
                        >
                          {isHost ? 'Você (Professor)' : msg.senderName}
                        </span>
                        {msg.recipient !== 'all' && (
                          <span className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold shrink-0 bg-[#f9ab00]/15 text-[#f9ab00]">
                            Privado
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[10px] font-mono text-[#9aa0a6]">
                          {formatTime(msg.timestamp)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onPinMessage(isPinned ? null : msg.id)}
                          title={isPinned ? 'Desafixar mensagem' : 'Fixar mensagem'}
                          aria-label={isPinned ? 'Desafixar mensagem' : 'Fixar mensagem'}
                          className={`p-1 rounded-full hover:bg-[#2a2a30] transition-opacity cursor-pointer ${
                            isPinned ? 'opacity-100 text-[#a8c7fa]' : 'opacity-40 group-hover:opacity-100 text-[#9aa0a6]'
                          }`}
                        >
                          {isPinned ? <PinOff className="w-3 h-3" /> : <Pin className="w-3 h-3" />}
                        </button>
                      </div>
                    </div>

                    <p className="text-xs text-[#e3e3e3] leading-relaxed break-words selectable">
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
            className="p-3 shrink-0 border-t border-white/10"
          >
            <div className="flex items-center gap-1.5 pl-3.5 pr-1.5 py-1 rounded-full bg-[#202025] border border-white/10 focus-within:border-[#a8c7fa] transition-m3">
              <input
                type="text"
                maxLength={1000}
                value={draftText}
                onChange={(e) => setDraftText(e.target.value)}
                placeholder={
                  selectedChannel === 'all'
                    ? 'Mensagem para todos (turma)...'
                    : `Privado para ${activeChannelLabel}...`
                }
                className="flex-1 min-w-0 bg-transparent text-xs text-[#e3e3e3] placeholder:text-[#9aa0a6]/70 outline-none py-1.5"
              />
              <button
                type="submit"
                disabled={!draftText.trim()}
                aria-label="Enviar mensagem"
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 bg-[#a8c7fa] text-[#062e6f] transition-m3 cursor-pointer hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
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
            {/* Chave 1: Prof -> Alunos */}
            <div className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 bg-[#202025] border border-white/10">
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-[#e3e3e3]">
                  Compartilhar materiais (Prof → Alunos)
                </span>
                <span className="block text-[11px] text-[#9aa0a6]">
                  {filesEnabled ? 'Downloads liberados na rede' : 'Compartilhamento pausado'}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={filesEnabled}
                aria-label="Compartilhar materiais (Prof para Alunos)"
                onClick={() => onSetFilesEnabled(!filesEnabled)}
                className="w-11 h-6 rounded-full p-0.5 transition-m3 cursor-pointer shrink-0 flex items-center"
                style={{
                  background: filesEnabled ? '#46d378' : 'rgba(255, 255, 255, 0.16)',
                  justifyContent: filesEnabled ? 'flex-end' : 'flex-start',
                }}
              >
                <span
                  className="w-5 h-5 rounded-full shadow-sm transition-m3"
                  style={{
                    background: filesEnabled ? '#052e16' : '#e3e3e3',
                  }}
                />
              </button>
            </div>

            {/* Chave 2: Alunos -> Prof */}
            <div className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3 bg-[#202025] border border-white/10">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-xs font-semibold text-[#e3e3e3] truncate">
                    Permitir entrega de arquivos (Alunos → Prof)
                  </span>
                </div>
                <span className="flex items-center gap-1 text-[11px] text-[#9aa0a6] mt-0.5">
                  <ShieldCheck className="w-3 h-3 text-[#a8c7fa] shrink-0" />
                  <span className="truncate">
                    Limite: {maxUploadSizeMb} MB • Executáveis bloqueados
                  </span>
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={studentUploadsEnabled}
                aria-label="Permitir entrega de arquivos (Alunos para Prof)"
                onClick={() => onSetStudentUploadsEnabled(!studentUploadsEnabled)}
                className="w-11 h-6 rounded-full p-0.5 transition-m3 cursor-pointer shrink-0 flex items-center"
                style={{
                  background: studentUploadsEnabled ? '#46d378' : 'rgba(255, 255, 255, 0.16)',
                  justifyContent: studentUploadsEnabled ? 'flex-end' : 'flex-start',
                }}
              >
                <span
                  className="w-5 h-5 rounded-full shadow-sm transition-m3"
                  style={{
                    background: studentUploadsEnabled ? '#052e16' : '#e3e3e3',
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
              className="w-full py-2.5 px-4 rounded-full text-xs font-semibold flex items-center justify-center gap-2 bg-[#a8c7fa] text-[#062e6f] transition-m3 cursor-pointer hover:brightness-110 active:scale-[0.98]"
            >
              <FilePlus className="w-4 h-4" />
              <span>Escolher arquivos</span>
            </button>

            {stagedFiles.length > 0 && (
              <div className="rounded-2xl p-3 bg-[#202025] border border-[#a8c7fa]/35 space-y-2.5 animate-fade-in">
                <div className="flex items-center justify-between gap-2 pb-2 border-b border-white/10">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#e3e3e3] cursor-pointer min-w-0">
                    <input
                      type="checkbox"
                      checked={stagedFiles.length > 0 && selectedStagedCount === stagedFiles.length}
                      onChange={onToggleAllStagedFiles}
                      className="rounded border-white/25 accent-[#a8c7fa] cursor-pointer shrink-0"
                    />
                    <span className="truncate">
                      Prontos para envio ({selectedStagedCount}/{stagedFiles.length})
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={onClearStagedFiles}
                    className="text-[11px] text-[#9aa0a6] hover:text-[#f28b82] transition-colors cursor-pointer shrink-0"
                  >
                    Limpar
                  </button>
                </div>

                <div className="space-y-1.5 max-h-36 overflow-y-auto pr-0.5">
                  {stagedFiles.map((item) => (
                    <div
                      key={item.path}
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl bg-[#1a1a1e] border border-white/10"
                    >
                      <label className="flex items-center gap-2 min-w-0 flex-1 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={item.selected}
                          onChange={() => onToggleStagedFile(item.path)}
                          className="rounded border-white/25 accent-[#a8c7fa] cursor-pointer shrink-0"
                        />
                        <div className="min-w-0">
                          <span
                            className="block text-xs font-medium text-[#e3e3e3] truncate"
                            title={item.name}
                          >
                            {item.name}
                          </span>
                          <span className="block text-[10px] font-mono text-[#9aa0a6]">
                            {item.size > 0 ? formatFileSize(item.size) : 'Arquivo selecionado'}
                          </span>
                        </div>
                      </label>

                      <button
                        type="button"
                        onClick={() => onRemoveStagedFile(item.path)}
                        aria-label={`Remover ${item.name} da fila`}
                        title="Remover da fila"
                        className="p-1 rounded-full hover:bg-[#2a2a30] text-[#9aa0a6] hover:text-[#f28b82] transition-colors cursor-pointer shrink-0"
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
                  className="w-full py-2 px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 bg-[#46d378] text-[#052e16] transition-m3 cursor-pointer hover:brightness-110 active:scale-[0.98] disabled:opacity-40 disabled:cursor-not-allowed"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Enviar selecionados ({selectedStagedCount})</span>
                </button>
              </div>
            )}
          </div>

          {/* Lista de materiais compartilhados (Prof -> Alunos) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between px-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9aa0a6]">
                Materiais enviados ({files.length})
              </span>
            </div>

            {files.length === 0 ? (
              <div className="rounded-2xl px-3.5 py-4 text-center bg-[#202025] border border-white/10">
                <p className="text-xs font-medium text-[#e3e3e3]/80">
                  Nenhum material enviado
                </p>
                <p className="text-[11px] text-[#9aa0a6] mt-0.5">
                  Use &ldquo;Escolher arquivos&rdquo; para preparar e liberar materiais para a turma.
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {files.map((file) => (
                  <div
                    key={file.id}
                    className="rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2.5 bg-[#202025] border border-white/10"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-[#a8c7fa]/15 text-[#a8c7fa]">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span
                          className="block text-xs font-medium text-[#e3e3e3] truncate"
                          title={file.name}
                        >
                          {file.name}
                        </span>
                        <div className="flex items-center gap-2 text-[11px] text-[#9aa0a6]">
                          <span className="font-mono">{formatFileSize(file.size)}</span>
                          <span>•</span>
                          <span
                            className="inline-flex items-center gap-1 font-mono"
                            style={{ color: file.downloadCount > 0 ? '#46d378' : '#9aa0a6' }}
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
                      className="p-1.5 rounded-full hover:bg-[#2a2a30] transition-colors cursor-pointer shrink-0 text-[#f28b82]"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Lista de entregas recebidas dos alunos (Alunos -> Prof) */}
          <div className="space-y-2 pt-2 border-t border-white/10">
            <div className="flex items-center justify-between gap-2 px-0.5">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#9aa0a6] flex items-center gap-1.5">
                <UploadCloud className="w-3.5 h-3.5 text-[#a8c7fa]" />
                <span>Entregas dos alunos ({uploads.length})</span>
              </span>

              <button
                type="button"
                onClick={onOpenUploadsFolder}
                title="Abrir pasta onde os arquivos dos alunos são salvos"
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[#202025] hover:bg-[#2a2a30] border border-white/10 text-[#a8c7fa] transition-m3 cursor-pointer shrink-0"
              >
                <FolderOpen className="w-3 h-3" />
                <span>Abrir pasta de entregas</span>
              </button>
            </div>

            {sortedUploads.length === 0 ? (
              <div className="rounded-2xl px-3.5 py-4 text-center bg-[#202025] border border-white/10">
                <p className="text-xs font-medium text-[#e3e3e3]/80">
                  Nenhuma entrega recebida ainda
                </p>
                <p className="text-[11px] text-[#9aa0a6] mt-0.5">
                  {studentUploadsEnabled
                    ? 'Os arquivos enviados pelos alunos aparecerão aqui em tempo real.'
                    : 'Ative a opção acima para liberar o envio de arquivos pelos alunos.'}
                </p>
              </div>
            ) : (
              <div className="space-y-1.5">
                {sortedUploads.map((upload) => (
                  <div
                    key={upload.id}
                    className="rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2.5 bg-[#202025] border border-white/10"
                  >
                    <div className="min-w-0 flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-[#46d378]/15 text-[#46d378]">
                        <FileCheck2 className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <span
                          className="block text-xs font-medium text-[#e3e3e3] truncate"
                          title={upload.fileName}
                        >
                          {upload.fileName}
                        </span>
                        <span className="block text-[11px] text-[#9aa0a6] truncate">
                          {upload.studentName} • <span className="font-mono">{upload.enrollment}</span>
                        </span>
                      </div>
                    </div>

                    <div className="text-right shrink-0">
                      <span className="block text-[11px] font-mono font-medium text-[#e3e3e3]">
                        {formatFileSize(upload.size)}
                      </span>
                      <span className="block text-[10px] font-mono text-[#9aa0a6]">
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
