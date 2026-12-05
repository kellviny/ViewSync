import { NotebookPen, Radio, RefreshCw, UserRound } from 'lucide-react'
import type { RoomMode } from '../../domain/models/RoomState'

interface WaitingScreenProps {
  viewerName: string
  viewerEnrollment?: string
  roomMode?: RoomMode
  isConnected: boolean
  isStreaming?: boolean
  onChangeIdentity: () => void
  onOpenNotes?: () => void
}

const getInitials = (name: string): string => {
  const trimmed = name.trim()
  if (!trimmed) return 'AL'
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export const WaitingScreen = ({
  viewerName,
  viewerEnrollment,
  roomMode = 'normal',
  isConnected,
  isStreaming = false,
  onChangeIdentity,
  onOpenNotes,
}: WaitingScreenProps) => {
  const showEnrollment =
    roomMode === 'institutional' && !!viewerEnrollment && !viewerEnrollment.startsWith('VIS-')

  return (
    <div className="w-full max-w-md mx-auto px-4 animate-fade-in">
      <div className="glass-panel rounded-3xl border border-white/10 p-7 sm:p-8 flex flex-col items-center text-center shadow-2xl">
        {/* Ícone calmo M3 */}
        <div className="w-20 h-20 rounded-3xl bg-vs-primary/10 border border-vs-primary/20 flex items-center justify-center mb-5">
          <Radio className="w-9 h-9 text-vs-primary animate-pulse" />
        </div>

        {/* Chip de status da sala */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-vs-text-secondary mb-4">
          <span
            className={`w-2 h-2 rounded-full ${
              !isConnected
                ? 'bg-vs-danger animate-pulse'
                : isStreaming
                ? 'bg-vs-live animate-pulse'
                : 'bg-vs-hand'
            }`}
          />
          <span>
            {!isConnected
              ? 'Reconectando à sala...'
              : isStreaming
              ? 'Entrando na transmissão...'
              : 'Aguardando Professor'}
          </span>
        </div>

        <h2 className="text-xl font-semibold text-white tracking-tight mb-2">
          Sala de Aula Digital
        </h2>
        <p className="text-sm text-vs-text-secondary leading-relaxed max-w-xs">
          {isStreaming
            ? 'Autenticando sua entrada. O vídeo aparecerá automaticamente em instantes.'
            : 'O professor ainda não iniciou o compartilhamento da tela. Assim que a aula começar, você entrará automaticamente.'}
        </p>

        {/* Cartão discreto com identificação atual do aluno */}
        <div className="w-full mt-6 p-3.5 rounded-2xl bg-vs-surface-container border border-white/10 flex items-center gap-3 text-left">
          <div className="w-10 h-10 rounded-full bg-vs-primary/15 border border-vs-primary/30 flex items-center justify-center text-xs font-bold text-vs-primary shrink-0">
            {viewerName ? getInitials(viewerName) : <UserRound className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-vs-text-secondary">Identificado como</p>
            <p className="text-sm font-semibold text-white truncate">
              {viewerName || 'Aluno'}
            </p>
            {showEnrollment && (
              <p className="text-[11px] font-mono text-vs-primary truncate mt-0.5">
                {viewerEnrollment}
              </p>
            )}
          </div>
        </div>

        {/* Ações secundárias (Caderno Local + Trocar identificação) */}
        <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
          {onOpenNotes && (
            <button
              type="button"
              onClick={onOpenNotes}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-vs-primary/15 hover:bg-vs-primary/25 border border-vs-primary/30 text-xs font-semibold text-vs-primary transition-m3 active:scale-95 cursor-pointer"
            >
              <NotebookPen className="w-3.5 h-3.5" />
              <span>Abrir Caderno</span>
            </button>
          )}

          <button
            type="button"
            onClick={onChangeIdentity}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 hover:bg-vs-surface-container-high border border-white/10 text-xs font-medium text-vs-text-secondary hover:text-vs-text-primary transition-m3 active:scale-95 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Trocar identificação</span>
          </button>
        </div>
      </div>
    </div>
  )
}
