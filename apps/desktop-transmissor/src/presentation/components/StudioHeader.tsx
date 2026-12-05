import { History, Monitor, Settings, Square, Wifi } from 'lucide-react'

interface StudioHeaderProps {
  isConnected: boolean
  isStreaming: boolean
  networkName?: string
  onStopStream?: () => void
  onOpenHistory?: () => void
  onOpenSettings?: () => void
}

export const StudioHeader = ({
  isConnected,
  isStreaming,
  networkName,
  onStopStream,
  onOpenHistory,
  onOpenSettings,
}: StudioHeaderProps) => {
  return (
    <header
      className="relative z-40 flex flex-wrap items-center justify-between gap-3 px-6 py-3 shrink-0 bg-[#101012] border-b border-white/10"
      style={{ minHeight: '62px' }}
    >
      {/* Marca ViewSync */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-9 h-9 rounded-2xl bg-[#a8c7fa]/15 border border-[#a8c7fa]/30 text-[#a8c7fa] flex items-center justify-center shrink-0">
          <Monitor className="w-4 h-4" />
        </div>
        <div>
          <h1 className="text-base font-bold leading-tight tracking-tight text-[#e3e3e3]">
            View<span className="text-[#a8c7fa]">Sync</span>
          </h1>
          <p className="text-[11px] leading-tight text-[#9aa0a6]">
            Estúdio do Professor
          </p>
        </div>
      </div>

      {/* Controles e Status à direita */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {networkName && networkName !== 'Detectando...' && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-[#202025] border border-white/10 text-[#9aa0a6]">
            <Wifi className="w-3.5 h-3.5 shrink-0 text-[#a8c7fa]" />
            <span className="max-w-[180px] truncate text-[#e3e3e3]">{networkName}</span>
          </div>
        )}

        <div
          className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium border ${
            isConnected
              ? 'bg-[#46d378]/15 border-[#46d378]/30 text-[#46d378]'
              : 'bg-[#f28b82]/15 border-[#f28b82]/30 text-[#f28b82]'
          }`}
        >
          <span
            className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-[#46d378]' : 'bg-[#f28b82] animate-pulse'
            }`}
          />
          <span>{isConnected ? 'Servidor ativo' : 'Conectando'}</span>
        </div>

        {onOpenHistory && (
          <button
            type="button"
            onClick={onOpenHistory}
            title="Abrir histórico de aulas salvas"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#202025] hover:bg-[#2a2a30] border border-white/10 text-[#e3e3e3] transition-m3 cursor-pointer active:scale-95"
          >
            <History className="w-3.5 h-3.5 shrink-0 text-[#a8c7fa]" />
            <span>Histórico de Aulas</span>
          </button>
        )}

        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            title="Abrir configurações da sala e transmissão"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-[#202025] hover:bg-[#2a2a30] border border-white/10 text-[#e3e3e3] transition-m3 cursor-pointer active:scale-95"
          >
            <Settings className="w-3.5 h-3.5 shrink-0 text-[#a8c7fa]" />
            <span>Configurações</span>
          </button>
        )}

        {isStreaming && onStopStream && (
          <button
            type="button"
            onClick={onStopStream}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-[#f28b82]/15 hover:bg-[#f28b82]/25 border border-[#f28b82]/35 text-[#f28b82] transition-m3 cursor-pointer active:scale-95"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Encerrar Transmissão</span>
          </button>
        )}
      </div>
    </header>
  )
}
