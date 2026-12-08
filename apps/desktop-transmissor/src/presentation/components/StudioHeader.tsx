import { History, Monitor, Settings, Square, Wifi } from 'lucide-react'
import { ThemeSwitcher } from './ThemeSwitcher'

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
      className="relative z-40 flex flex-wrap items-center justify-between gap-3 px-6 py-3 shrink-0 bg-m3-bg border-b border-m3-outline-variant/45 transition-m3"
      style={{ minHeight: '62px' }}
    >
      {/* Marca ViewSync */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="w-9 h-9 rounded-2xl bg-m3-secondary-container text-m3-on-secondary-container flex items-center justify-center shrink-0">
          <Monitor className="w-4 h-4" />
        </div>
        <div>
          <h1 className="text-base font-bold leading-tight tracking-tight text-m3-on-surface">
            View<span className="text-m3-primary">Sync</span>
          </h1>
          <p className="text-[11px] leading-tight text-m3-on-surface-variant">
            Estúdio do Anfitrião
          </p>
        </div>
      </div>

      {/* Controles e Status à direita */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {networkName && networkName !== 'Detectando...' && (
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-m3-container border border-m3-outline-variant/40 text-m3-on-surface">
            <Wifi className="w-3.5 h-3.5 shrink-0 text-m3-primary" />
            <span className="max-w-[180px] truncate text-m3-on-surface">{networkName}</span>
          </div>
        )}

        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium bg-m3-container border border-m3-outline-variant/40 text-m3-on-surface">
          <span
            className={`w-2 h-2 rounded-full ${
              isConnected ? 'bg-m3-tertiary' : 'bg-m3-error animate-pulse'
            }`}
          />
          <span>{isConnected ? 'Servidor ativo' : 'Conectando'}</span>
        </div>

        <ThemeSwitcher menuPlacement="bottom" align="right" />

        {onOpenHistory && (
          <button
            type="button"
            onClick={onOpenHistory}
            title="Abrir histórico de sessões salvas"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-m3-container hover:bg-m3-container-high border border-m3-outline-variant/50 text-m3-on-surface m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
          >
            <History className="w-3.5 h-3.5 shrink-0 text-m3-primary" />
            <span>Histórico de Sessões</span>
          </button>
        )}

        {onOpenSettings && (
          <button
            type="button"
            onClick={onOpenSettings}
            title="Abrir configurações da sala e transmissão"
            className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium bg-m3-container hover:bg-m3-container-high border border-m3-outline-variant/50 text-m3-on-surface m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
          >
            <Settings className="w-3.5 h-3.5 shrink-0 text-m3-primary" />
            <span>Configurações</span>
          </button>
        )}

        {isStreaming && onStopStream && (
          <button
            type="button"
            onClick={onStopStream}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold bg-m3-danger text-m3-on-danger hover:brightness-110 m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Encerrar Transmissão</span>
          </button>
        )}
      </div>
    </header>
  )
}
