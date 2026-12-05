import {
  AlertTriangle,
  ArrowDownToLine,
  Cast,
  Check,
  Copy,
  Loader2,
  PhoneOff,
  RefreshCw,
  RotateCcw,
  Wifi,
} from 'lucide-react'
import type { AppMode } from '../../domain/models/StreamConfig'
import type { UpdateStatusPayload } from '../../infrastructure/types/window'
import type { CopyTarget } from '../hooks/useTransmissorController'

export type StudioHeaderProps = {
  appMode: AppMode
  isConnected: boolean
  isStreaming: boolean
  networkName: string
  serverIp: string
  serverPort: number
  serverHostname: string
  mdnsUrl: string
  ipUrl: string
  mdnsActive: boolean
  copied: boolean
  copiedTarget: CopyTarget
  updateStatus: UpdateStatusPayload
  onCopyUrl: (targetUrl?: string, target?: CopyTarget) => void
  onCheckForUpdates: () => void
  onDownloadUpdate: () => void
  onQuitAndInstallUpdate: () => void
  onOpenExternalUrl: (url: string) => void
  onStopStream: () => void
}

export const StudioHeader = ({
  appMode,
  isConnected,
  isStreaming,
  networkName,
  serverIp,
  serverPort,
  serverHostname,
  mdnsUrl,
  ipUrl,
  mdnsActive,
  copied,
  copiedTarget,
  updateStatus,
  onCopyUrl,
  onCheckForUpdates,
  onDownloadUpdate,
  onQuitAndInstallUpdate,
  onOpenExternalUrl,
  onStopStream,
}: StudioHeaderProps) => {
  const isInstitutional = appMode === 'institutional'
  const quickTarget: CopyTarget = mdnsActive ? 'mdns' : 'ip'
  const quickUrl = mdnsActive ? mdnsUrl : ipUrl
  const quickDisplay = mdnsActive
    ? `${serverHostname}:${serverPort}`
    : `${serverIp}:${serverPort}`
  const isQuickCopied = copied && copiedTarget === quickTarget

  const displayNetwork =
    networkName && networkName !== 'Detectando...'
      ? networkName
      : isConnected
        ? 'Wi-Fi / LAN'
        : 'Conectando...'

  const renderUpdatePill = () => {
    const { state, availableVersion, percent, releaseUrl } = updateStatus

    if (state === 'checking') {
      return (
        <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)]/60">
          <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin text-[var(--m3-primary)]" />
          Verificando...
        </span>
      )
    }

    if (state === 'downloading') {
      return (
        <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium bg-[var(--m3-primary-container)]/65 text-[var(--m3-on-primary-container)] border border-[var(--m3-primary)]/30">
          <Loader2 aria-hidden="true" className="w-3.5 h-3.5 animate-spin" />
          Baixando {percent ?? 0}%
        </span>
      )
    }

    if (state === 'downloaded') {
      return (
        <button
          type="button"
          onClick={onQuitAndInstallUpdate}
          className="m3-interactive inline-flex items-center gap-1.5 h-8 px-3.5 rounded-full text-xs font-semibold bg-[var(--m3-live-solid)] hover:brightness-110 text-white cursor-pointer"
        >
          <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
          Update pronto • Reiniciar
        </button>
      )
    }

    if (state === 'available') {
      const versionLabel = availableVersion ? ` v${availableVersion}` : ''
      return (
        <button
          type="button"
          onClick={onDownloadUpdate}
          className="m3-btn-tonal h-8 px-3.5 text-xs font-semibold"
        >
          <ArrowDownToLine aria-hidden="true" className="w-3.5 h-3.5" />
          Nova versão{versionLabel} • Baixar
        </button>
      )
    }

    if (state === 'error') {
      return (
        <button
          type="button"
          onClick={onCheckForUpdates}
          className="m3-interactive inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium bg-[var(--m3-warning-container)] text-[var(--m3-warning)] border border-[var(--m3-warning)]/30 hover:brightness-110 cursor-pointer"
        >
          <AlertTriangle aria-hidden="true" className="w-3.5 h-3.5" />
          Verificar update
        </button>
      )
    }

    if (state === 'dev') {
      return (
        <button
          type="button"
          onClick={() => onOpenExternalUrl(releaseUrl)}
          className="m3-interactive inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)]/60 cursor-pointer"
        >
          <RefreshCw aria-hidden="true" className="w-3 h-3" />
          Releases
        </button>
      )
    }

    if (state === 'not-available') {
      return (
        <button
          type="button"
          onClick={onCheckForUpdates}
          aria-label="Aplicativo atualizado. Verificar atualizações novamente"
          className="m3-interactive inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)]/50 cursor-pointer"
        >
          <Check aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-live)]" />
          Atualizado
        </button>
      )
    }

    return (
      <button
        type="button"
        onClick={onCheckForUpdates}
        className="m3-interactive inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)]/60 cursor-pointer"
      >
        <RefreshCw aria-hidden="true" className="w-3 h-3" />
        Verificar update
      </button>
    )
  }

  return (
    <header className="h-14 px-5 bg-[var(--m3-surface)] border-b border-[var(--m3-outline-variant)]/40 flex items-center justify-between gap-4 shrink-0">
      {/* Left: Emblem + Brand + Mode Chip + Version */}
      <div className="flex items-center gap-2.5 min-w-0">
        <div
          aria-hidden="true"
          className="w-8 h-8 rounded-xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0"
        >
          <Cast className="w-4 h-4" />
        </div>

        <h1 className="text-[15px] font-semibold tracking-tight text-[var(--m3-on-surface)]">
          ViewSync
        </h1>

        <span className="inline-flex items-center h-6 px-2.5 rounded-full text-[11px] font-medium bg-[var(--m3-primary-container)]/45 text-[var(--m3-on-primary-container)] border border-[var(--m3-primary)]/25">
          {isInstitutional ? 'Institucional' : 'Padrão'}
        </span>

        <span className="hidden sm:inline-flex items-center h-6 px-2 rounded-full font-mono text-[11px] text-[var(--m3-on-surface-variant)] bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/45">
          v{updateStatus.currentVersion}
        </span>
      </div>

      {/* Right: Updater + Network + Live URL + Stop CTA */}
      <div className="flex items-center gap-2 shrink-0">
        {renderUpdatePill()}

        <div className="hidden md:inline-flex items-center gap-2 h-8 px-3 rounded-full text-xs font-medium bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)]/50">
          <span
            aria-hidden="true"
            className="w-2 h-2 rounded-full shrink-0"
            style={{
              backgroundColor: isConnected ? 'var(--m3-live)' : 'var(--m3-warning)',
            }}
          />
          <Wifi aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
          <span className="max-w-[160px] truncate text-[var(--m3-on-surface)]">
            {displayNetwork}
          </span>
        </div>

        {isStreaming && serverIp !== 'Carregando...' && (
          <button
            type="button"
            onClick={() => onCopyUrl(quickUrl, quickTarget)}
            aria-label={`Copiar endereço da sala ${quickDisplay}`}
            className="m3-interactive hidden lg:inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-mono font-medium bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)]/60 cursor-pointer"
          >
            <span>{quickDisplay}</span>
            {isQuickCopied ? (
              <Check aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-live)]" />
            ) : (
              <Copy aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
            )}
          </button>
        )}

        {isStreaming && (
          <button
            type="button"
            onClick={onStopStream}
            className="m3-interactive inline-flex items-center gap-2 bg-[#ea4335] hover:bg-[#d93025] text-white rounded-full px-4 h-9 text-xs font-medium cursor-pointer"
          >
            <PhoneOff aria-hidden="true" className="w-3.5 h-3.5" />
            Encerrar transmissão
          </button>
        )}
      </div>
    </header>
  )
}
