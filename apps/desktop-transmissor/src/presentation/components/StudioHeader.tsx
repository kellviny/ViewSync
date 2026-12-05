import { History, Monitor, Square, Wifi } from 'lucide-react'

interface StudioHeaderProps {
  isConnected: boolean
  isStreaming: boolean
  networkName?: string
  onStopStream?: () => void
  onOpenHistory?: () => void
}

export const StudioHeader = ({
  isConnected,
  isStreaming,
  networkName,
  onStopStream,
  onOpenHistory,
}: StudioHeaderProps) => {
  return (
    <header
      className="relative z-40 flex items-center justify-between gap-4 px-6 py-3 shrink-0"
      style={{
        background: 'rgba(16, 16, 18, 0.92)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        borderBottom: '1px solid rgba(255, 255, 255, 0.08)',
        minHeight: '60px',
      }}
    >
      {/* Marca ViewSync */}
      <div className="flex items-center gap-3 shrink-0">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: 'var(--vs-primary-container)',
            color: 'var(--vs-primary)',
            border: '1px solid rgba(168, 199, 250, 0.25)',
          }}
        >
          <Monitor className="w-4 h-4" />
        </div>
        <div>
          <h1 className="text-base font-bold leading-tight tracking-tight text-[#e3e3e3]">
            View<span style={{ color: 'var(--vs-primary)' }}>Sync</span>
          </h1>
          <p className="text-[11px] leading-tight" style={{ color: 'var(--vs-text-secondary)' }}>
            Estúdio do Professor
          </p>
        </div>
      </div>

      {/* Controles e Status à direita */}
      <div className="flex items-center gap-2.5 shrink-0">
        {onOpenHistory && (
          <button
            type="button"
            onClick={onOpenHistory}
            title="Abrir histórico de aulas salvas"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium transition-m3 cursor-pointer hover:bg-[#2a2a30] hover:border-white/20 active:scale-95"
            style={{
              background: 'var(--vs-surface-container)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: 'var(--vs-text-primary)',
            }}
          >
            <History className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--vs-primary)' }} />
            <span>Histórico</span>
          </button>
        )}

        {networkName && networkName !== 'Detectando...' && (
          <div
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium"
            style={{
              background: 'var(--vs-surface-container)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: 'var(--vs-text-secondary)',
            }}
          >
            <Wifi className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--vs-primary)' }} />
            <span className="max-w-[180px] truncate">{networkName}</span>
          </div>
        )}

        <div
          className="flex items-center gap-2 px-3 py-1.5 rounded-full text-xs font-medium"
          style={{
            background: isConnected ? 'rgba(70, 211, 120, 0.12)' : 'rgba(242, 139, 130, 0.12)',
            border: `1px solid ${isConnected ? 'rgba(70, 211, 120, 0.28)' : 'rgba(242, 139, 130, 0.28)'}`,
            color: isConnected ? 'var(--vs-live)' : 'var(--vs-danger)',
          }}
        >
          <span
            className={`w-2 h-2 rounded-full ${isConnected ? '' : 'animate-pulse'}`}
            style={{
              background: isConnected ? 'var(--vs-live)' : 'var(--vs-danger)',
            }}
          />
          <span>{isConnected ? 'Servidor ativo' : 'Conectando'}</span>
        </div>

        {isStreaming && onStopStream && (
          <button
            type="button"
            onClick={onStopStream}
            className="flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-semibold transition-m3 cursor-pointer hover:brightness-110 active:scale-95"
            style={{
              background: 'rgba(242, 139, 130, 0.16)',
              border: '1px solid rgba(242, 139, 130, 0.35)',
              color: 'var(--vs-danger)',
            }}
          >
            <Square className="w-3.5 h-3.5 fill-current" />
            <span>Encerrar transmissão</span>
          </button>
        )}
      </div>
    </header>
  )
}
