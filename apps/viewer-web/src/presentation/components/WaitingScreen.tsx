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
  if (!trimmed) return 'PA'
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
      <div className="bg-m3-surface rounded-[28px] border border-m3-outline-variant/40 p-7 sm:p-8 flex flex-col items-center text-center shadow-[0_8px_32px_rgba(0,0,0,0.12)]">
        {/* Ícone calmo M3 */}
        <div className="w-20 h-20 rounded-3xl bg-m3-secondary-container text-m3-on-secondary-container flex items-center justify-center mb-5">
          <Radio className="w-9 h-9" />
        </div>

        {/* Chip de status da sala */}
        <div
          className={`inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium mb-4 ${
            !isConnected
              ? 'bg-m3-error-container text-m3-on-error-container'
              : isStreaming
              ? 'bg-m3-tertiary-container text-m3-on-tertiary-container'
              : 'bg-m3-warning-container text-m3-on-warning-container'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              !isConnected
                ? 'bg-m3-danger'
                : isStreaming
                ? 'bg-m3-tertiary'
                : 'bg-m3-on-warning-container'
            }`}
          />
          <span>
            {!isConnected
              ? 'Reconectando à sala...'
              : isStreaming
              ? 'Entrando na transmissão...'
              : 'Aguardando Anfitrião'}
          </span>
        </div>

        <h2 className="text-xl font-semibold text-m3-on-surface tracking-tight mb-2">
          Sala de Transmissão
        </h2>
        <p className="text-sm text-m3-on-surface-variant leading-relaxed max-w-xs">
          {isStreaming
            ? 'Autenticando sua entrada. O vídeo aparecerá automaticamente em instantes.'
            : 'O anfitrião ainda não iniciou o compartilhamento da tela. Assim que a transmissão começar, você entrará automaticamente.'}
        </p>

        {/* Cartão discreto com identificação atual do participante */}
        <div className="w-full mt-6 p-3.5 rounded-2xl bg-m3-container border border-m3-outline-variant/40 flex items-center gap-3 text-left">
          <div className="w-10 h-10 rounded-full bg-m3-secondary-container flex items-center justify-center text-xs font-bold text-m3-on-secondary-container shrink-0">
            {viewerName ? getInitials(viewerName) : <UserRound className="w-4 h-4" />}
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-[11px] text-m3-on-surface-variant">Participante</p>
            <p className="text-sm font-semibold text-m3-on-surface truncate">
              {viewerName || 'Participante'}
            </p>
            {showEnrollment && (
              <p className="text-[11px] font-mono text-m3-primary truncate mt-0.5">
                {viewerEnrollment}
              </p>
            )}
          </div>
        </div>

        {/* Ações secundárias (Caderno Local + Trocar identificação) */}
        <div className="mt-5 flex flex-wrap items-center justify-center gap-2.5">
          {onOpenNotes && (
            <button
              type="button"
              onClick={onOpenNotes}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-m3-secondary-container text-m3-on-secondary-container m3-state-layer text-xs font-semibold active:scale-95 transition-transform cursor-pointer"
            >
              <NotebookPen className="w-3.5 h-3.5" />
              <span>Abrir Caderno</span>
            </button>
          )}

          <button
            type="button"
            onClick={onChangeIdentity}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-m3-container-high text-m3-on-surface border border-m3-outline-variant/50 m3-state-layer text-xs font-medium active:scale-95 transition-transform cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Trocar identificação</span>
          </button>
        </div>
      </div>
    </div>
  )
}
