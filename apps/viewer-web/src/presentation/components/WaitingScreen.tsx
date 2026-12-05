import { MonitorPlay, UserRoundPen, Users, Wifi } from 'lucide-react'

export type WaitingScreenProps = {
  viewerName?: string
  viewerEnrollment?: string
  isInstitutional?: boolean
  isConnected?: boolean
  isAuthenticating?: boolean
  networkName?: string
  connectedCount?: number
  onResetIdentity?: () => void
}

export const WaitingScreen = ({
  viewerName,
  viewerEnrollment,
  isInstitutional = false,
  isConnected = true,
  isAuthenticating = false,
  networkName,
  connectedCount = 0,
  onResetIdentity,
}: WaitingScreenProps) => {
  const initial = viewerName?.trim().charAt(0).toUpperCase() || 'A'

  return (
    <div className="w-full max-w-lg mx-auto px-6 py-8 flex flex-col items-center text-center gap-6 m3-animate-in">
      {/* Subtle Tonal M3 Illustration */}
      <div className="relative w-28 h-28 flex items-center justify-center" aria-hidden="true">
        <div className="absolute inset-0 rounded-full bg-[var(--m3-primary-container)]/35 m3-lounge-pulse" />
        <div className="absolute inset-3 rounded-full bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)]/50" />
        <div className="relative z-10 w-14 h-14 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shadow-md">
          <MonitorPlay className="w-7 h-7" aria-hidden="true" />
        </div>
      </div>

      {/* Lounge Heading & Status */}
      <div className="space-y-2 max-w-md">
        <h2 className="text-xl sm:text-2xl font-semibold text-[var(--m3-on-surface)] tracking-tight">
          {isAuthenticating
            ? 'Entrando na transmissão ao vivo...'
            : 'Aguardando o professor iniciar a apresentação'}
        </h2>
        <p className="text-sm text-[var(--m3-on-surface-variant)] leading-relaxed">
          {isAuthenticating
            ? 'Validando seu acesso à sala local para abrir o vídeo em tempo real.'
            : 'Você já está conectado à sala. Assim que o compartilhamento de tela começar, a aula aparecerá automaticamente aqui.'}
        </p>
      </div>

      {/* Connected Student & LAN Info Card */}
      <div className="w-full max-w-sm rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/50 p-4 space-y-3">
        {viewerName && (
          <div className="flex items-center gap-3 text-left">
            <div
              className="w-10 h-10 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold text-sm flex items-center justify-center shrink-0"
              aria-hidden="true"
            >
              {initial}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[var(--m3-on-surface)] truncate">
                {viewerName}
              </p>
              <p className="text-xs text-[var(--m3-on-surface-variant)] truncate">
                {isInstitutional && viewerEnrollment ? (
                  <span className="font-mono text-[var(--m3-primary)]">{viewerEnrollment}</span>
                ) : (
                  'Participante conectado'
                )}
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--m3-live-container)] text-[var(--m3-live)] shrink-0">
              <span className="w-1.5 h-1.5 rounded-full bg-[var(--m3-live)]" aria-hidden="true" />
              <span>Pronto</span>
            </span>
          </div>
        )}

        <div className="pt-2.5 border-t border-[var(--m3-outline-variant)]/40 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--m3-on-surface-variant)]">
          <span className="inline-flex items-center gap-1.5 truncate">
            <Wifi
              className={`w-3.5 h-3.5 shrink-0 ${
                isConnected ? 'text-[var(--m3-live)]' : 'text-[var(--m3-warning)]'
              }`}
              aria-hidden="true"
            />
            <span className="truncate">{networkName || 'Rede Local (LAN)'}</span>
          </span>

          {connectedCount > 0 && (
            <span className="inline-flex items-center gap-1.5 shrink-0">
              <Users className="w-3.5 h-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
              <span>
                {connectedCount} {connectedCount === 1 ? 'na sala' : 'na sala'}
              </span>
            </span>
          )}
        </div>
      </div>

      {/* Action: Change Identity */}
      {onResetIdentity && (
        <button
          type="button"
          onClick={onResetIdentity}
          className="m3-btn-tonal rounded-full px-5 min-h-11 text-sm font-medium text-[var(--m3-on-surface)]"
        >
          <UserRoundPen className="w-4 h-4 text-[var(--m3-primary)]" aria-hidden="true" />
          <span>Alterar minha identificação</span>
        </button>
      )}
    </div>
  )
}
