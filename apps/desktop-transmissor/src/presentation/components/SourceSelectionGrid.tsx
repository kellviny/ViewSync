import { useState } from 'react'
import { Check, Monitor, ShieldAlert } from 'lucide-react'
import type { ScreenAccessStatus } from '../../infrastructure/types/window'
import type { DesktopSource } from '../../domain/models/DesktopSource'

interface SourceSelectionGridProps {
  sources: DesktopSource[]
  selectedSource: string | null
  onSelectSource: (sourceId: string) => void
  screenAccess?: ScreenAccessStatus
  onRequestScreenAccess?: (openSettings: boolean) => void
  onRestartApp?: () => void
}

export const SourceSelectionGrid = ({
  sources,
  selectedSource,
  onSelectSource,
  screenAccess = 'granted',
  onRequestScreenAccess,
  onRestartApp,
}: SourceSelectionGridProps) => {
  // Depois do primeiro clique o pedido já está registrado: clicar de novo só
  // faria o macOS repetir o alerta, então o botão sai de cena.
  const [requested, setRequested] = useState(false)

  return (
    <div className="animate-fade-up space-y-4">
      <div className="flex items-center gap-3">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
          style={{
            background: 'rgba(168, 199, 250, 0.14)',
            border: '1px solid rgba(168, 199, 250, 0.25)',
            color: 'var(--vs-primary)',
          }}
        >
          <Monitor className="w-4 h-4" />
        </div>
        <div>
          <h2 className="text-sm font-semibold tracking-tight text-[#e3e3e3]">
            Selecionar Fonte
          </h2>
          <p className="text-xs" style={{ color: 'var(--vs-text-secondary)' }}>
            Escolha a tela ou janela para transmitir aos alunos
          </p>
        </div>
      </div>

      {screenAccess !== 'granted' ? (
        <div
          className="glass-panel rounded-2xl p-5 space-y-4"
          style={{
            borderColor: 'rgba(242, 139, 130, 0.35)',
          }}
        >
          <div className="flex items-start gap-3">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(242, 139, 130, 0.14)',
                border: '1px solid rgba(242, 139, 130, 0.3)',
                color: 'var(--vs-danger)',
              }}
            >
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#e3e3e3]">
                Permissão de Gravação de Tela necessária
              </h3>
              <p className="text-xs leading-relaxed" style={{ color: 'var(--vs-text-secondary)' }}>
                O macOS precisa autorizar o ViewSync a capturar a tela. Autorize em{' '}
                <strong className="text-[#e3e3e3]">
                  Ajustes do Sistema › Privacidade e Segurança › Gravação de Tela
                </strong>
                . Depois de marcar o ViewSync na lista, use{' '}
                <strong className="text-[#e3e3e3]">Reiniciar o app</strong> — o macOS não aplica
                a autorização ao processo que já está aberto.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="button"
              onClick={() => {
                setRequested(true)
                onRequestScreenAccess?.(true)
              }}
              disabled={requested}
              className="px-4 py-2 rounded-full text-xs font-semibold transition-m3 cursor-pointer hover:brightness-110 active:scale-95 disabled:opacity-45 disabled:cursor-default"
              style={{
                background: 'var(--vs-primary)',
                color: 'var(--vs-on-primary)',
              }}
            >
              {requested ? 'Aguardando autorização…' : 'Abrir Ajustes do Sistema'}
            </button>
            <button
              type="button"
              onClick={() => onRequestScreenAccess?.(false)}
              className="px-4 py-2 rounded-full text-xs font-medium transition-m3 cursor-pointer hover:bg-white/10"
              style={{
                background: 'var(--vs-surface-container-high)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: 'var(--vs-text-primary)',
              }}
            >
              Já autorizei — verificar
            </button>
            <button
              type="button"
              onClick={() => onRestartApp?.()}
              className="px-4 py-2 rounded-full text-xs font-medium transition-m3 cursor-pointer hover:bg-white/10"
              style={{
                background: 'var(--vs-surface-container)',
                border: '1px solid rgba(255, 255, 255, 0.1)',
                color: 'var(--vs-text-secondary)',
              }}
            >
              Reiniciar o app
            </button>
          </div>
        </div>
      ) : sources.length === 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="rounded-2xl overflow-hidden bg-[#1a1a1e] border border-white/10"
            >
              <div className="aspect-video shimmer" />
              <div className="p-3">
                <div className="shimmer h-3 rounded-full w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
          {sources.map((source, idx) => {
            const isSelected = selectedSource === source.id
            return (
              <button
                key={source.id}
                type="button"
                onClick={() => onSelectSource(source.id)}
                className={`group rounded-2xl overflow-hidden text-left bg-[#1a1a1e] transition-m3 cursor-pointer animate-fade-up active:scale-[0.99] ${
                  isSelected
                    ? 'border-[#a8c7fa]'
                    : 'border-white/10 hover:border-white/25 hover:bg-[#202025]'
                }`}
                style={{
                  animationDelay: `${idx * 35}ms`,
                  borderWidth: isSelected ? '1.5px' : '1px',
                  borderStyle: 'solid',
                  boxShadow: isSelected ? '0 0 0 1px rgba(168, 199, 250, 0.35)' : 'none',
                }}
              >
                <div
                  className="relative aspect-video overflow-hidden"
                  style={{ background: 'var(--vs-surface-stage)' }}
                >
                  <img
                    src={source.thumbnail}
                    alt={source.name}
                    className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                      isSelected ? 'opacity-100' : 'opacity-80 group-hover:opacity-100'
                    }`}
                  />

                  {isSelected && (
                    <div
                      className="absolute top-2.5 right-2.5 w-7 h-7 rounded-full flex items-center justify-center shadow-md animate-scale-in"
                      style={{
                        background: 'var(--vs-primary)',
                        color: 'var(--vs-on-primary)',
                      }}
                    >
                      <Check className="w-4 h-4 stroke-[2.5]" />
                    </div>
                  )}
                </div>

                <div
                  className="px-3.5 py-2.5 flex items-center gap-2 border-t border-white/5"
                  style={{
                    background: isSelected ? 'rgba(168, 199, 250, 0.1)' : 'transparent',
                  }}
                >
                  <Monitor
                    className="w-3.5 h-3.5 shrink-0"
                    style={{
                      color: isSelected ? 'var(--vs-primary)' : 'var(--vs-text-secondary)',
                    }}
                  />
                  <span
                    className="text-xs font-medium truncate"
                    style={{
                      color: isSelected ? 'var(--vs-text-primary)' : 'var(--vs-text-secondary)',
                    }}
                  >
                    {source.name}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
