import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import {
  Download,
  FileText,
  Hand,
  Lock,
  MessageSquare,
  PauseCircle,
  Pin,
  Send,
  Users,
} from 'lucide-react'
import type { ChatMessage, ChatMode, SharedFile } from '../../domain/models/RoomState'
import { getServerOrigin } from '../../infrastructure/signaling/serverOrigin'

interface ChatTabProps {
  messages: ChatMessage[]
  pinnedMessage?: ChatMessage | null
  currentUserRole?: 'host' | 'student'
  currentUserIds?: string[]
  currentUserName?: string
  chatMode?: ChatMode
  chatPaused?: boolean
  onSendMessage: (text: string, recipient?: string) => void
  isHandRaised?: boolean
  onToggleHand?: () => void
  files?: SharedFile[]
  filesEnabled?: boolean
  serverOrigin?: string
  downloadedFileIds?: string[]
  onMarkFileDownloaded?: (fileId: string) => void
}

const URL_REGEX = /(https?:\/\/[^\s<>"']+)/gi

const formatTime = (ts: number): string => {
  const d = new Date(ts)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

const formatFileSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1)
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

const renderMessageTextWithLinks = (text: string, isMe: boolean): React.ReactNode => {
  const parts = text.split(URL_REGEX)
  if (parts.length <= 1) return text

  return parts.map((part, index) => {
    if (/^https?:\/\//i.test(part)) {
      const trailingMatch = part.match(/[.,;:!?)]+$/)
      const cleanUrl = trailingMatch ? part.slice(0, -trailingMatch[0].length) : part
      const trailing = trailingMatch ? trailingMatch[0] : ''
      return (
        <Fragment key={`${index}-${cleanUrl}`}>
          <a
            href={cleanUrl}
            target="_blank"
            rel="noopener noreferrer"
            className={`underline underline-offset-2 break-all ${
              isMe ? 'text-current font-medium hover:opacity-80' : 'text-m3-primary hover:opacity-80'
            }`}
          >
            {cleanUrl}
          </a>
          {trailing}
        </Fragment>
      )
    }
    return <Fragment key={index}>{part}</Fragment>
  })
}

type TimelineItem =
  | { kind: 'message'; timestamp: number; message: ChatMessage }
  | { kind: 'file'; timestamp: number; file: SharedFile }

export const ChatTab = ({
  messages,
  pinnedMessage = null,
  currentUserRole = 'student',
  currentUserIds = [],
  currentUserName,
  chatMode = 'all',
  chatPaused = false,
  onSendMessage,
  isHandRaised = false,
  onToggleHand,
  files = [],
  filesEnabled = true,
  serverOrigin,
  downloadedFileIds = [],
  onMarkFileDownloaded,
}: ChatTabProps) => {
  const [inputText, setInputText] = useState('')
  const messagesEndRef = useRef<HTMLDivElement | null>(null)
  const resolvedOrigin = (serverOrigin ?? getServerOrigin()).replace(/\/$/, '')

  const normalizedMyIds = useMemo(
    () =>
      new Set(
        currentUserIds
          .map((id) => id.trim().toUpperCase())
          .filter(Boolean)
      ),
    [currentUserIds]
  )

  const downloadedSet = useMemo(() => new Set(downloadedFileIds), [downloadedFileIds])

  const isIdMine = (candidateId?: string): boolean => {
    if (!candidateId) return false
    return normalizedMyIds.has(candidateId.trim().toUpperCase())
  }

  const visibleMessages = useMemo(() => {
    if (currentUserRole === 'host') {
      return messages
    }

    return messages.filter((msg) => {
      const isPrivate = Boolean(msg.recipient && msg.recipient !== 'all')
      if (!isPrivate) return true

      const senderNormalized = msg.senderId?.trim().toUpperCase() ?? ''
      const recipientNormalized = msg.recipient?.trim().toUpperCase() ?? ''
      const isFromMe =
        (senderNormalized !== '' && normalizedMyIds.has(senderNormalized)) ||
        (normalizedMyIds.size === 0 &&
          Boolean(currentUserName) &&
          msg.senderName === currentUserName &&
          msg.senderRole === 'student')
      const isToMe = recipientNormalized !== '' && normalizedMyIds.has(recipientNormalized)

      return isFromMe || isToMe
    })
  }, [messages, currentUserRole, normalizedMyIds, currentUserName])

  const timelineItems = useMemo<TimelineItem[]>(() => {
    const items: TimelineItem[] = visibleMessages.map((message) => ({
      kind: 'message',
      timestamp: message.timestamp,
      message,
    }))

    if (filesEnabled && files.length > 0) {
      for (const file of files) {
        items.push({
          kind: 'file',
          timestamp: file.addedAt || 0,
          file,
        })
      }
    }

    items.sort((a, b) => a.timestamp - b.timestamp)
    return items
  }, [visibleMessages, filesEnabled, files])

  // Auto-scroll ao receber nova mensagem ou arquivo
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [timelineItems.length])

  const isInputDisabled = currentUserRole === 'student' && chatPaused
  const hasDraftText = inputText.trim().length > 0

  const handleSend = (e: React.FormEvent) => {
    e.preventDefault()
    if (isInputDisabled) return
    const trimmed = inputText.trim()
    if (!trimmed) return

    const recipient = chatMode === 'direct' ? 'host' : 'all'
    onSendMessage(trimmed, recipient)
    setInputText('')
  }

  return (
    <div className="flex flex-col h-full overflow-hidden select-none">
      {/* Banner fixo indicando o Modo do Chat para o Participante */}
      <div className="px-4 py-2.5 border-b border-m3-outline-variant/40 flex items-center justify-between bg-m3-container shrink-0">
        <div className="flex items-center gap-2 text-xs text-m3-on-surface font-medium min-w-0">
          {chatMode === 'direct' ? (
            <>
              <Lock className="w-3.5 h-3.5 text-m3-on-surface-variant shrink-0" />
              <span className="truncate">Chat privado com o anfitrião</span>
            </>
          ) : (
            <>
              <Users className="w-3.5 h-3.5 text-m3-on-surface-variant shrink-0" />
              <span className="truncate">Chat aberto para a sala</span>
            </>
          )}
        </div>
        <span className="text-[10px] px-2.5 py-0.5 rounded-full font-semibold shrink-0 bg-m3-container-high text-m3-on-surface-variant">
          {chatMode === 'direct' ? 'Privado' : 'Aberto'}
        </span>
      </div>

      {/* Aviso neutro quando o chat está pausado */}
      {chatPaused && (
        <div className="px-4 py-2 border-b border-m3-outline-variant/40 bg-m3-container-high flex items-center gap-2 text-[11px] font-medium text-m3-on-surface shrink-0 animate-fade-in">
          <PauseCircle className="w-3.5 h-3.5 text-m3-on-surface-variant shrink-0" />
          <span>O chat foi desativado pelo anfitrião no momento.</span>
        </div>
      )}

      {/* Banner de Mensagem Fixada no Topo (Pin) */}
      {pinnedMessage && (
        <div className="mx-3.5 mt-3 mb-1 p-3 rounded-2xl bg-m3-container border border-m3-outline-variant/40 flex items-start gap-2.5 animate-fade-in shrink-0">
          <div className="w-6 h-6 rounded-full bg-m3-secondary-container flex items-center justify-center shrink-0 mt-0.5">
            <Pin className="w-3 h-3 text-m3-on-secondary-container fill-current" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[11px] font-semibold text-m3-primary block truncate">
              Fixado • {pinnedMessage.senderName}
            </span>
            <p className="text-xs text-m3-on-surface mt-0.5 break-words selectable font-normal leading-relaxed">
              {renderMessageTextWithLinks(pinnedMessage.text, false)}
            </p>
          </div>
        </div>
      )}

      {/* Lista Unificada estilo Google Meet (Mensagens + Materiais Recebidos) */}
      <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
        {timelineItems.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-m3-on-surface-variant">
            <div className="w-12 h-12 rounded-2xl bg-m3-container border border-m3-outline-variant/40 flex items-center justify-center mb-3">
              <MessageSquare className="w-6 h-6 text-m3-on-surface-variant" />
            </div>
            <p className="text-xs font-semibold text-m3-on-surface">
              Nenhuma mensagem enviada ainda
            </p>
            <p className="text-[11px] text-m3-on-surface-variant mt-1 max-w-[230px] leading-relaxed">
              {chatMode === 'direct'
                ? 'Suas mensagens serão enviadas diretamente para o anfitrião.'
                : 'Suas mensagens serão visíveis para o anfitrião e para toda a sala.'}
            </p>
          </div>
        ) : (
          timelineItems.map((item) => {
            if (item.kind === 'file') {
              const { file } = item
              const isNew = !downloadedSet.has(file.id)

              return (
                <div key={`file-${file.id}`} className="py-1 animate-fade-in">
                  <div className="h-px bg-m3-outline-variant/60 mb-2.5" />
                  <a
                    href={`${resolvedOrigin}/api/files/${encodeURIComponent(file.id)}`}
                    download={file.name}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => onMarkFileDownloaded?.(file.id)}
                    className="flex items-center justify-between gap-2.5 p-2.5 rounded-2xl bg-m3-container border border-m3-outline-variant/40 m3-state-layer transition-colors group"
                    title={`Baixar ${file.name}`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-8 h-8 rounded-xl bg-m3-secondary-container text-m3-on-secondary-container flex items-center justify-center shrink-0">
                        <FileText className="w-4 h-4" />
                      </div>
                      <div className="min-w-0">
                        <div className="flex items-center gap-1.5">
                          <span className="text-xs font-semibold text-m3-on-surface truncate group-hover:text-m3-primary transition-colors">
                            {file.name}
                          </span>
                          {isNew && (
                            <span className="px-1.5 py-0.5 rounded-full bg-m3-tertiary-container text-m3-on-tertiary-container text-[9px] font-semibold shrink-0">
                              Novo
                            </span>
                          )}
                        </div>
                        <span className="text-[10px] text-m3-on-surface-variant tabular-nums block">
                          Material do anfitrião • {formatFileSize(file.size)}
                        </span>
                      </div>
                    </div>

                    <span className="w-8 h-8 rounded-full bg-m3-container-high text-m3-primary flex items-center justify-center shrink-0">
                      <Download className="w-4 h-4" />
                    </span>
                  </a>
                  <div className="h-px bg-m3-outline-variant/60 mt-2.5" />
                </div>
              )
            }

            const msg = item.message
            const isMe =
              (currentUserRole === 'host' && msg.senderRole === 'host') ||
              isIdMine(msg.senderId) ||
              (normalizedMyIds.size === 0 &&
                Boolean(currentUserName) &&
                msg.senderName === currentUserName &&
                msg.senderRole === currentUserRole)
            const isHost = msg.senderRole === 'host'
            const isPrivate = Boolean(msg.recipient && msg.recipient !== 'all')

            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isMe ? 'items-end' : 'items-start'} animate-fade-in`}
              >
                {/* Cabeçalho limpo estilo Google Meet */}
                <div className="flex items-center gap-1.5 mb-1 px-1 flex-wrap">
                  <span
                    className={`text-[11px] font-semibold ${
                      isHost && !isMe ? 'text-m3-primary' : 'text-m3-on-surface-variant'
                    }`}
                  >
                    {isMe ? 'Você' : isHost ? `${msg.senderName} • Anfitrião` : msg.senderName}
                  </span>

                  {isPrivate && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-m3-container-high text-m3-on-surface-variant text-[9px] font-semibold">
                      <Lock className="w-2.5 h-2.5" />
                      Privado
                    </span>
                  )}

                  <span className="text-[10px] text-m3-on-surface-variant/75 tabular-nums">
                    {formatTime(msg.timestamp)}
                  </span>
                </div>

                {/* Corpo da Mensagem */}
                <div
                  className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed break-words selectable ${
                    isMe
                      ? 'bg-m3-secondary-container text-m3-on-secondary-container rounded-tr-xs'
                      : isHost
                      ? 'bg-m3-container-high text-m3-on-surface rounded-tl-xs'
                      : 'bg-m3-container text-m3-on-surface rounded-tl-xs'
                  }`}
                >
                  {renderMessageTextWithLinks(msg.text, isMe)}
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Caixa de Entrada de Texto + Botão Levantar a Mão (Shape Morph) */}
      <form
        onSubmit={handleSend}
        className="p-3 border-t border-m3-outline-variant/40 shrink-0 bg-m3-surface"
      >
        <div className="flex items-center gap-2">
          {currentUserRole === 'student' && onToggleHand && (
            <button
              type="button"
              onClick={onToggleHand}
              title={isHandRaised ? 'Abaixar a mão' : 'Levantar a mão'}
              aria-label={isHandRaised ? 'Abaixar a mão' : 'Levantar a mão'}
              aria-pressed={isHandRaised}
              className={`w-10 h-10 flex items-center justify-center shrink-0 m3-state-layer m3-shape-morph cursor-pointer active:scale-95 ${
                isHandRaised
                  ? 'rounded-[13px] bg-m3-warning-container text-m3-on-warning-container font-semibold'
                  : 'rounded-full bg-m3-container-high text-m3-on-surface'
              }`}
            >
              <Hand className="w-4 h-4" />
            </button>
          )}

          <div className="relative flex-1 flex items-center">
            <input
              type="text"
              value={inputText}
              onChange={(e) => setInputText(e.target.value)}
              disabled={isInputDisabled}
              placeholder={
                isInputDisabled
                  ? 'Chat desativado pelo anfitrião...'
                  : chatMode === 'direct'
                  ? 'Mensagem privada para o anfitrião...'
                  : 'Enviar uma mensagem...'
              }
              maxLength={1000}
              className="w-full pl-4 pr-11 py-2.5 rounded-full bg-m3-container border border-m3-outline-variant text-[16px] sm:text-xs text-m3-on-surface placeholder-m3-on-surface-variant focus:border-m3-primary transition-colors outline-none disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              disabled={isInputDisabled || !hasDraftText}
              title="Enviar mensagem"
              aria-label="Enviar mensagem"
              className={`absolute right-1.5 w-8 h-8 rounded-full flex items-center justify-center transition-all cursor-pointer active:scale-95 disabled:pointer-events-none ${
                hasDraftText && !isInputDisabled
                  ? 'bg-m3-primary text-m3-on-primary m3-state-layer'
                  : 'bg-m3-container-highest text-m3-on-surface-variant/45'
              }`}
            >
              <Send className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
