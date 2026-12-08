import { Monitor, Wifi } from 'lucide-react'
import { ThemeSwitcher } from './ThemeSwitcher'

interface ViewerHeaderProps {
  isConnected: boolean
  isStreaming: boolean
  networkName?: string
  viewerName?: string
}

export const ViewerHeader = ({
  isConnected,
  isStreaming,
  networkName,
  viewerName,
}: ViewerHeaderProps) => (
  <header className="w-full h-14 px-4 sm:px-6 flex items-center justify-between border-b border-m3-outline-variant/40 bg-m3-surface z-20 shrink-0">
    {/* Marca ViewSync */}
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-8 h-8 rounded-xl bg-m3-secondary-container text-m3-on-secondary-container flex items-center justify-center shrink-0">
        <Monitor className="w-4 h-4" />
      </div>
      <h1 className="text-base font-semibold text-m3-on-surface tracking-tight truncate">
        ViewSync
      </h1>
    </div>

    {/* Indicadores de Rede, Status, Perfil e Tema */}
    <div className="flex items-center gap-2 shrink-0">
      {networkName && (
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-m3-container border border-m3-outline-variant/40 text-[11px] font-medium text-m3-on-surface-variant">
          <Wifi className="w-3 h-3 text-m3-primary" />
          <span className="max-w-[140px] truncate">{networkName}</span>
        </div>
      )}

      {viewerName && (
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-m3-container border border-m3-outline-variant/40 text-[11px] font-medium text-m3-on-surface">
          <span className="max-w-[120px] truncate">{viewerName}</span>
        </div>
      )}

      <div
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${
          isConnected
            ? 'bg-m3-tertiary-container text-m3-on-tertiary-container'
            : 'bg-m3-error-container text-m3-on-error-container'
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isConnected ? 'bg-m3-tertiary' : 'bg-m3-error'
          }`}
        />
        <span>{isConnected ? 'Online' : 'Offline'}</span>
      </div>

      {isStreaming && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-m3-tertiary-container text-[11px] font-semibold text-m3-on-tertiary-container">
          <span className="w-1.5 h-1.5 rounded-full bg-m3-tertiary" />
          <span>AO VIVO</span>
        </div>
      )}

      <ThemeSwitcher menuPlacement="bottom" align="right" compact />
    </div>
  </header>
)
