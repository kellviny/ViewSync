import { Monitor, Wifi } from 'lucide-react'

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
  <header className="w-full h-12 px-4 flex items-center justify-between border-b border-white/10 bg-vs-surface-dim/90 backdrop-blur-md z-20 shrink-0">
    {/* Marca ViewSync */}
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-7 h-7 rounded-lg bg-vs-primary/15 border border-vs-primary/30 flex items-center justify-center shrink-0">
        <Monitor className="w-4 h-4 text-vs-primary" />
      </div>
      <h1 className="text-sm font-semibold text-white tracking-tight truncate">
        ViewSync
      </h1>
    </div>

    {/* Indicadores de Rede, Status e Perfil */}
    <div className="flex items-center gap-2 shrink-0">
      {networkName && (
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-medium text-vs-text-secondary">
          <Wifi className="w-3 h-3 text-vs-primary" />
          <span className="max-w-[140px] truncate">{networkName}</span>
        </div>
      )}

      {viewerName && (
        <div className="hidden xs:flex sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-medium text-vs-text-primary">
          <span className="max-w-[120px] truncate">{viewerName}</span>
        </div>
      )}

      <div
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-medium ${
          isConnected
            ? 'bg-vs-live/10 border-vs-live/25 text-vs-live'
            : 'bg-vs-danger/10 border-vs-danger/25 text-vs-danger'
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isConnected ? 'bg-vs-live' : 'bg-vs-danger animate-pulse'
          }`}
        />
        <span>{isConnected ? 'Online' : 'Offline'}</span>
      </div>

      {isStreaming && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-vs-live/15 border border-vs-live/30 text-[11px] font-semibold text-vs-live">
          <span className="w-1.5 h-1.5 rounded-full bg-vs-live animate-pulse" />
          <span>AO VIVO</span>
        </div>
      )}
    </div>
  </header>
)
