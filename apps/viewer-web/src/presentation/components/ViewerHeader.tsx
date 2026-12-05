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
  <header className="w-full h-12 px-4 flex items-center justify-between border-b border-white/10 bg-[#1e1f22] z-20 shrink-0">
    {/* Marca ViewSync */}
    <div className="flex items-center gap-2.5 min-w-0">
      <div className="w-7 h-7 rounded-lg bg-[#004a77] text-[#c2e7ff] flex items-center justify-center shrink-0">
        <Monitor className="w-4 h-4" />
      </div>
      <h1 className="text-sm font-semibold text-[#e3e3e3] tracking-tight truncate">
        ViewSync
      </h1>
    </div>

    {/* Indicadores de Rede, Status e Perfil */}
    <div className="flex items-center gap-2 shrink-0">
      {networkName && (
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#28292c] border border-white/10 text-[11px] font-medium text-[#9aa0a6]">
          <Wifi className="w-3 h-3 text-[#a8c7fa]" />
          <span className="max-w-[140px] truncate">{networkName}</span>
        </div>
      )}

      {viewerName && (
        <div className="hidden xs:flex sm:flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#28292c] border border-white/10 text-[11px] font-medium text-[#e3e3e3]">
          <span className="max-w-[120px] truncate">{viewerName}</span>
        </div>
      )}

      <div
        className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium ${
          isConnected
            ? 'bg-[#1b3a24] text-[#81c995]'
            : 'bg-[#3c1e1e] text-[#f2b8b5]'
        }`}
      >
        <span
          className={`w-1.5 h-1.5 rounded-full ${
            isConnected ? 'bg-[#81c995]' : 'bg-[#f2b8b5]'
          }`}
        />
        <span>{isConnected ? 'Online' : 'Offline'}</span>
      </div>

      {isStreaming && (
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1b3a24] text-[11px] font-semibold text-[#81c995]">
          <span className="w-1.5 h-1.5 rounded-full bg-[#81c995]" />
          <span>AO VIVO</span>
        </div>
      )}
    </div>
  </header>
)
