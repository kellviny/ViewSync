import { useEffect, useMemo, useRef, useState } from 'react'
import { Hand, Lock, MessageSquare, PauseCircle, Pin, Send, Shield, Users } from 'lucide-react'
import type { ChatMessage, ChatMode } from '../../domain/models/RoomState'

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
}

const formatTime = (ts: number): string => {
  const d = new Date(ts)
  return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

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
}: ChatTabProps) => {
  const [inputText, setInputText] = useState('')
  const messagesEndRef = useRef<HTMLDivElement | null>(null)

  const normalizedMyIds = useMemo(
    () =>
      new Set(
        currentUserIds
          .map((id) => id.trim().toUpperCase())
          .filter(Boolean)
      ),
    [currentUserIds]
  )

  const isIdMine = (candidateId?: string): boolean => {
    if (!candidateId) return false
    return normalizedMyIds.has(candidateId.trim().toUpperCase())
  }

  // Filtra as mensagens em um fluxo único estilo WhatsApp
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

  // Auto-scroll ao receber nova mensagem
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [visibleMessages.length])

  const isInputDisabled = currentUserRole === 'student' && chatPaused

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
      {/* Banner fixo indicando o Modo do Chat para o Aluno */}
      <div className="px-3.5 py-2.5 border-b border-white/10 flex items-center justify-between bg-vs-surface-container/50 shrink-0">
        <div className="flex items-center gap-2 text-xs text-white/90 font-medium min-w-0">
          {chatMode === 'direct' ? (
            <>
              <Lock className="w-3.5 h-3.5 text-vs-primary shrink-0" />
              <span className="truncate">Chat Privado com o Professor</span>
            </>
          ) : (
            <>
              <Users className="w-3.5 h-3.5 text-vs-live shrink-0" />
              <span className="truncate">Chat Aberto para a Turma</span>
            </>
          )}
        </div>
        <span
          className={`text-[10px] px-2.5 py-0.5 rounded-full font-semibold shrink-0 ${
            chatMode === 'direct'
              ? 'bg-vs-primary/15 text-vs-primary border border-vs-primary/25'
              : 'bg-vs-live/15 text-vs-live border border-vs-live/25'
          }`}
        >
          {chatMode === 'direct' ? 'Privado' : 'Aberto'}
        </span>
      </div>

      {/* Aviso quando o chat está pausado */}
      {chatPaused && (
        <div className="px-3.5 py-2 border-b border-[#f9ab00]/25 bg-[#f9ab00]/10 flex items-center gap-2 text-[11px] font-medium text-[#f9ab00] shrink-0 animate-fade-in">
          <PauseCircle className="w-3.5 h-3.5 shrink-0" />
          <span>O chat foi pausado pelo professor no momento.</span>
        </div>
      )}

      {/* Banner de Mensagem Fixada no Topo (Pin) */}
      {pinnedMessage && (
        <div className="mx-3 mt-2.5 mb-1 p-2.5 rounded-2xl bg-vs-primary/10 border border-vs-primary/25 flex items-start gap-2.5 animate-fade-in shadow-sm shrink-0">
          <div className="w-6 h-6 rounded-full bg-vs-primary/20 flex items-center justify-center shrink-0 mt-0.5">
            <Pin className="w-3 h-3 text-vs-primary fill-vs-primary" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[11px] font-semibold text-vs-primary block truncate">
              Fixado • {pinnedMessage.senderName}
            </span>
            <p className="text-xs text-white/90 mt-0.5 break-words selectable font-normal leading-relaxed">
              {pinnedMessage.text}
            </p>
          </div>
        </div>
      )}

      {/* Lista Unificada de Mensagens (Direita = Eu, Esquerda = Professor / Colegas) */}
      <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-3">
        {visibleMessages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-vs-text-secondary">
            <div className="w-12 h-12 rounded-2xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
              <MessageSquare className="w-6 h-6 text-white/25" />
            </div>
            <p className="text-xs font-semibold text-white/80">
              Nenhuma mensagem enviada ainda
            </p>
            <p className="text-[11px] text-white/45 mt-1 max-w-[230px] leading-relaxed">
              {chatMode === 'direct'
                ? 'Suas mensagens serão enviadas diretamente para o professor.'
                : 'Suas mensagens serão visíveis para o professor e para toda a turma.'}
            </p>
          </div>
        ) : (
          visibleMessages.map((msg) => {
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
                {/* Cabeçalho do Balão */}
                <div className="flex items-center gap-1.5 mb-1 px-1 flex-wrap">
                  <span className="text-[11px] font-semibold text-vs-text-secondary">
                    {isMe ? 'Você' : msg.senderName}
                  </span>

                  {isHost && !isMe && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-vs-primary/20 text-vs-primary text-[9px] font-semibold">
                      <Shield className="w-2.5 h-2.5" />
                      Professor
                    </span>
                  )}

                  {isPrivate && (
                    <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#f9ab00]/15 text-[#f9ab00] text-[9px] font-semibold">
                      <Lock className="w-2.5 h-2.5" />
                      Privado
                    </span>
                  )}

                  <span className="text-[10px] text-white/35 tabular-nums">
                    {formatTime(msg.timestamp)}
                  </span>
                </div>

                {/* Corpo da Mensagem (Direita = Eu, Esquerda = Professor / Colegas) */}
                <div
                  className={`max-w-[85%] px-3.5 py-2 rounded-2xl text-xs leading-relaxed break-words selectable shadow-sm ${
                    isMe
                      ? 'bg-vs-primary-container text-white rounded-tr-xs'
                      : isHost
                      ? 'bg-vs-primary/15 text-white border border-vs-primary/30 rounded-tl-xs'
                      : 'bg-vs-surface-container-high text-vs-text-primary border border-white/5 rounded-tl-xs'
                  }`}
                >
                  {msg.text}
                </div>
              </div>
            )
          })
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Caixa de Entrada de Texto com Botão de Levantar a Mão exclusivamente ao lado */}
      <form onSubmit={handleSend} className="p-3 border-t border-white/10 shrink-0 bg-vs-surface-container-low/60">
        <div className="flex items-center gap-2">
          {currentUserRole === 'student' && onToggleHand && (
            <button
              type="button"
              onClick={onToggleHand}
              title={isHandRaised ? 'Abaixar a mão' : 'Levantar a mão'}
              aria-label={isHandRaised ? 'Abaixar a mão' : 'Levantar a mão'}
              aria-pressed={isHandRaised}
              className={`w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-all cursor-pointer ${
                isHandRaised
                  ? 'bg-[#f9ab00] text-black font-bold shadow-lg shadow-[#f9ab00]/30 scale-105'
                  : 'bg-vs-surface-container hover:bg-[#f9ab00]/20 text-[#f9ab00] hover:text-white border border-white/10'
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
                  ? 'Chat pausado pelo professor...'
                  : chatMode === 'direct'
                  ? 'Escreva uma mensagem privada para o professor...'
                  : 'Escreva uma mensagem para a turma...'
              }
              maxLength={1000}
              className="w-full pl-4 pr-11 py-2.5 rounded-full bg-vs-surface-container border border-white/10 text-xs text-white placeholder-white/35 focus:border-vs-primary focus:bg-vs-surface-container-high transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            />
            <button
              type="submit"
              disabled={isInputDisabled || !inputText.trim()}
              title="Enviar mensagem"
              aria-label="Enviar mensagem"
              className="absolute right-1.5 w-7 h-7 rounded-full bg-vs-primary text-vs-on-primary flex items-center justify-center disabled:opacity-30 disabled:pointer-events-none hover:brightness-110 active:scale-95 transition-all shadow cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 ml-0.5" />
            </button>
          </div>
        </div>
      </form>
    </div>
  )
}
