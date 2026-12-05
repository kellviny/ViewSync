import { GraduationCap, MonitorPlay, UserRoundPen, Wifi, WifiOff } from 'lucide-react'

export type ViewerHeaderProps = {
  isConnected: boolean
  isStreaming: boolean
  isInstitutional: boolean
  networkName?: string
  hasViewerIdentity: boolean
  viewerName?: string
  viewerEnrollment?: string
  onSwitchIdentity?: () => void
}

export const ViewerHeader = ({
  isConnected,
  isStreaming,
  isInstitutional,
  networkName,
  hasViewerIdentity,
  viewerName,
  viewerEnrollment,
  onSwitchIdentity,
}: ViewerHeaderProps) => {
  const firstName = viewerName?.trim().split(/\s+/)[0] ?? ''

  return (
    <header className="h-12 shrink-0 px-3 sm:px-4 flex items-center justify-between gap-2 bg-[var(--m3-surface)] border-b border-[var(--m3-outline-variant)]/40 z-30">
      {/* Left: Brand Emblem + Room Mode Pill */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div className="w-8 h-8 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0">
          <MonitorPlay className="w-4 h-4" aria-hidden="true" />
        </div>

        <span className="text-sm font-semibold tracking-tight text-[var(--m3-on-surface)] truncate">
          ViewSync
        </span>

        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)]/50 shrink-0">
          {isInstitutional && (
            <GraduationCap className="w-3.5 h-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
          )}
          <span>{isInstitutional ? 'Institucional' : 'Padrão'}</span>
        </span>
      </div>

      {/* Right: LAN Status Pill + Student Identity Chip */}
      <div className="flex items-center gap-2 min-w-0">
        {isStreaming && (
          <div
            className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-[var(--m3-live-container)] text-[var(--m3-live)] border border-[var(--m3-live)]/30 shrink-0"
            aria-label="Transmissão ao vivo ativa"
          >
            <span className="w-2 h-2 rounded-full bg-[var(--m3-live)]" aria-hidden="true" />
            <span>Ao vivo</span>
          </div>
        )}

        <div
          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)]/50 max-w-[148px] sm:max-w-[220px]"
          title={
            isConnected
              ? `Conectado à rede local${networkName ? `: ${networkName}` : ''}`
              : 'Reconectando ao servidor local'
          }
        >
          {isConnected ? (
            <Wifi className="w-3.5 h-3.5 shrink-0 text-[var(--m3-live)]" aria-hidden="true" />
          ) : (
            <WifiOff className="w-3.5 h-3.5 shrink-0 text-[var(--m3-error)]" aria-hidden="true" />
          )}
          <span className="truncate font-medium">
            {isConnected ? networkName || 'Rede Local' : 'Reconectando'}
          </span>
        </div>

        {hasViewerIdentity && firstName && onSwitchIdentity && (
          <button
            type="button"
            onClick={onSwitchIdentity}
            aria-label={`Identificado como ${viewerName}. Trocar identificação`}
            title="Trocar identificação"
            className="min-w-11 min-h-11 px-2.5 rounded-full inline-flex items-center gap-2 text-xs font-medium bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)]/50 cursor-pointer shrink-0"
          >
            <span
              className="w-6 h-6 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] text-[11px] font-semibold inline-flex items-center justify-center uppercase shrink-0"
              aria-hidden="true"
            >
              {firstName.charAt(0)}
            </span>
            <span className="hidden md:inline max-w-[120px] truncate">{firstName}</span>
            {isInstitutional && viewerEnrollment && (
              <span className="hidden lg:inline font-mono text-[11px] text-[var(--m3-on-surface-variant)]">
                {viewerEnrollment}
              </span>
            )}
            <span className="text-[var(--m3-primary)] font-semibold hidden sm:inline">Trocar</span>
            <UserRoundPen className="w-3.5 h-3.5 text-[var(--m3-primary)] sm:hidden" aria-hidden="true" />
          </button>
        )}
      </div>
    </header>
  )
}
