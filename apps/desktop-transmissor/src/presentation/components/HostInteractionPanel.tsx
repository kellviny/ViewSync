import { useEffect, useMemo, useRef, useState } from 'react'
import {
  Download,
  FilePlus,
  FileText,
  FolderDown,
  Globe,
  Hand,
  Lock,
  MessageSquare,
  Pause,
  Pin,
  PinOff,
  Play,
  Send,
  Trash2,
  X,
} from 'lucide-react'
import type {
  ChatMessage,
  ChatMode,
  SharedFile,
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
  onSendMessage: (text: string, recipient: 'all' | string) => void
  onPinMessage: (messageId: string | null) => void
  onClearChat: () => void
  onSetChatMode: (mode: ChatMode) => void
  onSetChatPaused: (paused: boolean) => void
  onLowerHand: (enrollment: string) => void
  onLowerAllHands: () => void
  onPickAndAddFiles: () => void
  onRemoveFile: (fileId: string) => void
  onSetFilesEnabled: (enabled: boolean) => void
}

type ActiveTab = 'chat' | 'files'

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
  onSendMessage,
  onPinMessage,
  onClearChat,
  onSetChatMode,
  onSetChatPaused,
  onLowerHand,
  onLowerAllHands,
  onPickAndAddFiles,
  onRemoveFile,
  onSetFilesEnabled,
}: HostInteractionPanelProps) => {
  const [activeTab, setActiveTab] = useState<ActiveTab>('chat')
  const [selectedChannel, setSelectedChannel] = useState<string>('all')
  const [draftText, setDraftText] = useState('')
  const [confirmClear, setConfirmClear] = useState(false)
  const [readIds, setReadIds] = useState<Set<string>>(() => new Set())
  const messagesEndRef = useRef<HTMLDivElement>(null)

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
      className="glass-panel rounded-3xl border border-white/10 flex flex-col overflow-hidden h-[520px]"
      style={{ background: '#1a1a1e' }}
    >
      {/* ── Fila de Mãos Levantadas (Faixa Âmbar) ───────────────── */}
      {handQueue.length > 0 && (
        <section
          aria-label="Fila de mãos levantadas"
          className="px-3.5 py-2.5 shrink-0 space-y-2"
          style={{
            background: 'rgba(249, 171, 0, 0.12)',
            borderBottom: '1px solid rgba(249, 171, 0, 0.3)',
          }}
        >
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold" style={{ color: '#f9ab00' }}>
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
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold transition-m3 cursor-pointer hover:brightness-110 active:scale-95"
              style={{
                background: 'rgba(249, 171, 0, 0.2)',
                color: '#f9ab00',
              }}
            >
              Abaixar todas
            </button>
          </div>

          <div className="max-h-32 overflow-y-auto space-y-1 pr-0.5">
            {handQueue.map((viewer, index) => (
              <div
                key={viewer.socketId ?? viewer.enrollment}
                className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl"
                style={{
                  background: '#202025',
                  border: '1px solid rgba(249, 171, 0, 0.22)',
                }}
              >
                <div className="min-w-0 flex items-center gap-2">
                  <span
                    className="w-5 h-5 rounded-full text-[10px] font-bold font-mono flex items-center justify-center shrink-0"
                    style={{
                      background: 'rgba(249, 171, 0, 0.18)',
                      color: '#f9ab00',
                    }}
                  >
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
                  className="px-2.5 py-1 rounded-full text-[11px] font-medium shrink-0 transition-m3 cursor-pointer hover:bg-white/10 active:scale-95"
                  style={{
                    background: 'rgba(255, 255, 255, 0.06)',
                    color: '#e3e3e3',
                  }}
                >
                  Abaixar
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* ── Abas Chat / Arquivos ───────────────────────────────── */}
      <div
        className="px-3.5 pt-3 pb-2.5 shrink-0"
        style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}
      >
        <div
          className="grid grid-cols-2 gap-1 p-1 rounded-full"
          style={{
            background: '#202025',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          <button
            type="button"
            onClick={() => setActiveTab('chat')}
            className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full text-xs font-semibold transition-m3 cursor-pointer"
            style={{
              background: activeTab === 'chat' ? '#a8c7fa' : 'transparent',
              color: activeTab === 'chat' ? '#062e6f' : '#9aa0a6',
            }}
          >
            <MessageSquare className="w-3.5 h-3.5" />
            <span>Chat</span>
            {activeTab !== 'chat' && totalUnread > 0 && (
              <span
                className="px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono"
                style={{
                  background: '#a8c7fa',
                  color: '#062e6f',
                }}
              >
                {totalUnread}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('files')}
            className="flex items-center justify-center gap-1.5 py-1.5 px-3 rounded-full text-xs font-semibold transition-m3 cursor-pointer"
            style={{
              background: activeTab === 'files' ? '#a8c7fa' : 'transparent',
              color: activeTab === 'files' ? '#062e6f' : '#9aa0a6',
            }}
          >
            <FolderDown className="w-3.5 h-3.5" />
            <span>Arquivos</span>
            {files.length > 0 && (
              <span
                className="px-1.5 py-0.5 rounded-full text-[10px] font-bold font-mono"
                style={{
                  background: activeTab === 'files' ? 'rgba(6, 46, 111, 0.16)' : 'rgba(255, 255, 255, 0.08)',
                  color: activeTab === 'files' ? '#062e6f' : '#e3e3e3',
                }}
              >
                {files.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {activeTab === 'chat' ? (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Controles rápidos do Chat */}
          <div
            className="px-3.5 py-2 flex flex-wrap items-center justify-between gap-1.5 shrink-0"
            style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }}
          >
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => onSetChatMode(chatMode === 'all' ? 'direct' : 'all')}
                title={
                  chatMode === 'all'
                    ? 'Chat Aberto: todos veem as mensagens públicas. Clique para alternar para Privado.'
                    : 'Chat Privado: alunos enviam mensagens apenas para você. Clique para abrir.'
                }
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-m3 cursor-pointer hover:brightness-110 active:scale-95"
                style={{
                  background:
                    chatMode === 'direct'
                      ? 'rgba(249, 171, 0, 0.16)'
                      : 'rgba(168, 199, 250, 0.14)',
                  border:
                    chatMode === 'direct'
                      ? '1px solid rgba(249, 171, 0, 0.35)'
                      : '1px solid rgba(168, 199, 250, 0.25)',
                  color: chatMode === 'direct' ? '#f9ab00' : '#a8c7fa',
                }}
              >
                {chatMode === 'direct' ? (
                  <>
                    <Lock className="w-3 h-3" />
                    <span>Privado</span>
                  </>
                ) : (
                  <>
                    <Globe className="w-3 h-3" />
                    <span>Chat Aberto</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => onSetChatPaused(!chatPaused)}
                title={chatPaused ? 'Retomar envio de mensagens pelos alunos' : 'Pausar chat para os alunos'}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-m3 cursor-pointer hover:brightness-110 active:scale-95"
                style={{
                  background: chatPaused ? 'rgba(249, 171, 0, 0.18)' : '#202025',
                  border: chatPaused
                    ? '1px solid rgba(249, 171, 0, 0.35)'
                    : '1px solid rgba(255, 255, 255, 0.08)',
                  color: chatPaused ? '#f9ab00' : '#e3e3e3',
                }}
              >
                {chatPaused ? (
                  <>
                    <Play className="w-3 h-3" />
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

            {confirmClear ? (
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => {
                    onClearChat()
                    setConfirmClear(false)
                  }}
                  className="px-2 py-1 rounded-full text-[10px] font-semibold cursor-pointer transition-m3 hover:brightness-110"
                  style={{
                    background: 'rgba(242, 139, 130, 0.2)',
                    color: '#f28b82',
                  }}
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmClear(false)}
                  aria-label="Cancelar limpeza do chat"
                  className="p-1 rounded-full hover:bg-white/10 cursor-pointer"
                  style={{ color: '#9aa0a6' }}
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
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium transition-m3 cursor-pointer hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  color: '#f28b82',
                }}
              >
                <Trash2 className="w-3 h-3" />
                <span>Limpar</span>
              </button>
            )}
          </div>

          {/* Seletor de conversa multicanal */}
          <div
            className="px-3.5 py-2 flex items-center gap-1.5 overflow-x-auto shrink-0"
            style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.06)' }}
          >
            {channels.map((ch) => {
              const isSelected = selectedChannel === ch.id
              const unread = unreadByChannel[ch.id] ?? 0
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedChannel(ch.id)}
                  className="shrink-0 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium transition-m3 cursor-pointer"
                  style={{
                    background: isSelected ? 'rgba(168, 199, 250, 0.2)' : '#202025',
                    border: isSelected
                      ? '1px solid rgba(168, 199, 250, 0.45)'
                      : '1px solid rgba(255, 255, 255, 0.08)',
                    color: isSelected ? '#a8c7fa' : '#e3e3e3',
                  }}
                >
                  {ch.id !== 'all' && (
                    <span
                      className="w-1.5 h-1.5 rounded-full shrink-0"
                      style={{ background: ch.isOnline ? '#46d378' : '#9aa0a6' }}
                    />
                  )}
                  <span className="max-w-[115px] truncate">{ch.label}</span>
                  {unread > 0 && !isSelected && (
                    <span
                      className="px-1.5 rounded-full text-[10px] font-bold font-mono"
                      style={{
                        background: '#a8c7fa',
                        color: '#062e6f',
                      }}
                    >
                      {unread}
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          {/* Mensagem Fixada */}
          {pinnedMessage && (
            <div
              className="mx-3.5 mt-2.5 px-3 py-2 rounded-2xl flex items-start justify-between gap-2 shrink-0"
              style={{
                background: 'rgba(168, 199, 250, 0.12)',
                border: '1px solid rgba(168, 199, 250, 0.28)',
              }}
            >
              <div className="min-w-0 flex items-start gap-2">
                <Pin className="w-3.5 h-3.5 mt-0.5 shrink-0" style={{ color: '#a8c7fa' }} />
                <div className="min-w-0">
                  <span className="block text-[10px] font-semibold" style={{ color: '#a8c7fa' }}>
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
                className="p-1 rounded-full hover:bg-white/10 shrink-0 cursor-pointer"
                style={{ color: '#9aa0a6' }}
              >
                <PinOff className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          {/* Banner de Chat Pausado */}
          {chatPaused && (
            <div
              className="mx-3.5 mt-2 px-3 py-1.5 rounded-xl text-[11px] font-medium text-center shrink-0"
              style={{
                background: 'rgba(249, 171, 0, 0.1)',
                border: '1px solid rgba(249, 171, 0, 0.25)',
                color: '#f9ab00',
              }}
            >
              Chat pausado para os alunos
            </div>
          )}

          {/* Lista de mensagens */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2">
            {channelMessages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2">
                <MessageSquare className="w-7 h-7 opacity-30" style={{ color: '#a8c7fa' }} />
                <p className="text-xs font-medium text-[#e3e3e3]/80">
                  Nenhuma mensagem {selectedChannel === 'all' ? 'na turma' : `com ${activeChannelLabel}`}
                </p>
                <p className="text-[11px]" style={{ color: '#9aa0a6' }}>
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
                    className="group rounded-2xl px-3 py-2 space-y-1 transition-m3"
                    style={{
                      background: isHost ? 'rgba(168, 199, 250, 0.12)' : '#202025',
                      border: isPinned
                        ? '1px solid rgba(168, 199, 250, 0.45)'
                        : '1px solid rgba(255, 255, 255, 0.06)',
                    }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-1.5 min-w-0">
                        <span
                          className="text-[11px] font-semibold truncate"
                          style={{ color: isHost ? '#a8c7fa' : '#e3e3e3' }}
                        >
                          {isHost ? 'Você (Professor)' : msg.senderName}
                        </span>
                        {msg.recipient !== 'all' && (
                          <span
                            className="px-1.5 py-0.5 rounded-full text-[9px] font-semibold shrink-0"
                            style={{
                              background: 'rgba(249, 171, 0, 0.15)',
                              color: '#f9ab00',
                            }}
                          >
                            Privado
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-1 shrink-0">
                        <span className="text-[10px] font-mono" style={{ color: '#9aa0a6' }}>
                          {formatTime(msg.timestamp)}
                        </span>
                        <button
                          type="button"
                          onClick={() => onPinMessage(isPinned ? null : msg.id)}
                          title={isPinned ? 'Desafixar mensagem' : 'Fixar mensagem'}
                          aria-label={isPinned ? 'Desafixar mensagem' : 'Fixar mensagem'}
                          className={`p-1 rounded-full hover:bg-white/10 transition-opacity cursor-pointer ${
                            isPinned ? 'opacity-100' : 'opacity-40 group-hover:opacity-100'
                          }`}
                          style={{ color: isPinned ? '#a8c7fa' : '#9aa0a6' }}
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
            className="p-3 shrink-0"
            style={{ borderTop: '1px solid rgba(255, 255, 255, 0.08)' }}
          >
            <div
              className="flex items-center gap-1.5 pl-3.5 pr-1.5 py-1 rounded-full focus-within:border-[#a8c7fa] transition-m3"
              style={{
                background: '#202025',
                border: '1px solid rgba(255, 255, 255, 0.1)',
              }}
            >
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
                className="w-8 h-8 rounded-full flex items-center justify-center shrink-0 transition-m3 cursor-pointer hover:brightness-110 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
                style={{
                  background: '#a8c7fa',
                  color: '#062e6f',
                }}
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="flex-1 min-h-0 flex flex-col">
          {/* Chave ligar/desligar + Botão adicionar arquivos */}
          <div
            className="p-3.5 space-y-2.5 shrink-0"
            style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}
          >
            <div
              className="rounded-2xl px-3.5 py-2.5 flex items-center justify-between gap-3"
              style={{
                background: '#202025',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-[#e3e3e3]">
                  Compartilhar com alunos
                </span>
                <span className="block text-[11px]" style={{ color: '#9aa0a6' }}>
                  {filesEnabled ? 'Downloads liberados na rede' : 'Compartilhamento pausado'}
                </span>
              </div>

              <button
                type="button"
                role="switch"
                aria-checked={filesEnabled}
                aria-label="Alternar compartilhamento de arquivos para alunos"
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

            <button
              type="button"
              onClick={onPickAndAddFiles}
              className="w-full py-2.5 px-4 rounded-full text-xs font-semibold flex items-center justify-center gap-2 transition-m3 cursor-pointer hover:brightness-110 active:scale-[0.98]"
              style={{
                background: '#a8c7fa',
                color: '#062e6f',
              }}
            >
              <FilePlus className="w-4 h-4" />
              <span>Adicionar arquivo(s)</span>
            </button>
          </div>

          {/* Lista de arquivos compartilhados */}
          <div className="flex-1 min-h-0 overflow-y-auto px-3.5 py-3 space-y-2">
            {files.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4 gap-2">
                <FolderDown className="w-7 h-7 opacity-30" style={{ color: '#a8c7fa' }} />
                <p className="text-xs font-medium text-[#e3e3e3]/80">
                  Nenhum arquivo compartilhado
                </p>
                <p className="text-[11px]" style={{ color: '#9aa0a6' }}>
                  Adicione slides, PDFs ou códigos para os alunos baixarem diretamente pela rede local.
                </p>
              </div>
            ) : (
              files.map((file) => (
                <div
                  key={file.id}
                  className="rounded-2xl px-3 py-2.5 flex items-center justify-between gap-2.5"
                  style={{
                    background: '#202025',
                    border: '1px solid rgba(255, 255, 255, 0.08)',
                  }}
                >
                  <div className="min-w-0 flex items-center gap-2.5">
                    <div
                      className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                      style={{
                        background: 'rgba(168, 199, 250, 0.14)',
                        color: '#a8c7fa',
                      }}
                    >
                      <FileText className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span
                        className="block text-xs font-medium text-[#e3e3e3] truncate"
                        title={file.name}
                      >
                        {file.name}
                      </span>
                      <div className="flex items-center gap-2 text-[11px]" style={{ color: '#9aa0a6' }}>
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
                    className="p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                    style={{ color: '#f28b82' }}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))
            )}
          </div>

          {/* Rodapé discreto preparado para Backlog B1 */}
          <div
            className="px-3.5 py-2.5 text-center text-[11px] shrink-0"
            style={{
              color: '#9aa0a6',
              borderTop: '1px solid rgba(255, 255, 255, 0.08)',
            }}
          >
            Entrega de arquivos pelos alunos estará disponível em breve
          </div>
        </div>
      )}
    </aside>
  )
}
