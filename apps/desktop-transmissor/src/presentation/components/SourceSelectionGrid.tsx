import { useMemo, useState } from 'react'
import { AppWindow, Check, Monitor, RotateCw, ShieldAlert } from 'lucide-react'
import type { ScreenAccessStatus } from '../../infrastructure/types/window'
import type { DesktopSource } from '../../domain/models/DesktopSource'

type SourceFilter = 'all' | 'screen' | 'window'

interface SourceSelectionGridProps {
  sources: DesktopSource[]
  selectedSource: string | null
  onSelectSource: (sourceId: string) => void
  onRefreshSources?: () => void
  screenAccess?: ScreenAccessStatus
  onRequestScreenAccess?: (openSettings: boolean) => void
  onRestartApp?: () => void
}

export const SourceSelectionGrid = ({
  sources,
  selectedSource,
  onSelectSource,
  onRefreshSources,
  screenAccess = 'granted',
  onRequestScreenAccess,
  onRestartApp,
}: SourceSelectionGridProps) => {
  // Depois do primeiro clique o pedido já está registrado: clicar de novo só
  // faria o macOS repetir o alerta, então o botão sai de cena.
  const [requested, setRequested] = useState(false)
  const [filter, setFilter] = useState<SourceFilter>('all')
  const [isRefreshing, setIsRefreshing] = useState(false)

  const { screenCount, windowCount, filteredSources } = useMemo(() => {
    const screens = sources.filter((s) => s.id.startsWith('screen:'))
    const windows = sources.filter((s) => !s.id.startsWith('screen:'))
    const list =
      filter === 'screen' ? screens : filter === 'window' ? windows : sources
    return {
      screenCount: screens.length,
      windowCount: windows.length,
      filteredSources: list,
    }
  }, [sources, filter])

  const handleRefresh = async () => {
    if (!onRefreshSources || isRefreshing) return
    setIsRefreshing(true)
    try {
      await Promise.resolve(onRefreshSources())
    } finally {
      window.setTimeout(() => setIsRefreshing(false), 350)
    }
  }

  return (
    <div className="animate-fade-up space-y-3.5">
      {/* Barra de filtro Telas / Janelas estilo LanView */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 rounded-full bg-m3-container">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-full text-xs font-semibold m3-shape-morph cursor-pointer ${
              filter === 'all'
                ? 'bg-m3-secondary-container text-m3-on-secondary-container'
                : 'text-m3-on-surface-variant hover:text-m3-on-surface'
            }`}
          >
            Todas ({sources.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('screen')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold m3-shape-morph cursor-pointer ${
              filter === 'screen'
                ? 'bg-m3-secondary-container text-m3-on-secondary-container'
                : 'text-m3-on-surface-variant hover:text-m3-on-surface'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Telas ({screenCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('window')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold m3-shape-morph cursor-pointer ${
              filter === 'window'
                ? 'bg-m3-secondary-container text-m3-on-secondary-container'
                : 'text-m3-on-surface-variant hover:text-m3-on-surface'
            }`}
          >
            <AppWindow className="w-3.5 h-3.5" />
            <span>Janelas ({windowCount})</span>
          </button>
        </div>

        {onRefreshSources && screenAccess === 'granted' && (
          <button
            type="button"
            onClick={() => void handleRefresh()}
            disabled={isRefreshing}
            title="Atualizar lista de telas e janelas"
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-m3-container-high hover:bg-m3-container-highest border border-m3-outline-variant/45 text-m3-primary m3-state-layer m3-shape-morph cursor-pointer disabled:opacity-60"
          >
            <RotateCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Atualizar fontes</span>
          </button>
        )}
      </div>

      {screenAccess !== 'granted' ? (
        <div className="bg-m3-container border border-m3-outline-variant/45 rounded-2xl p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-m3-error-container text-m3-on-error-container">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-m3-on-surface">
                Permissão de Gravação de Tela necessária
              </h3>
              <p className="text-xs leading-relaxed text-m3-on-surface-variant">
                O macOS precisa autorizar o ViewSync a capturar a tela. Autorize em{' '}
                <strong className="text-m3-on-surface">
                  Ajustes do Sistema › Privacidade e Segurança › Gravação de Tela
                </strong>
                . Depois de marcar o ViewSync na lista, use{' '}
                <strong className="text-m3-on-surface">Reiniciar o app</strong> — o macOS não aplica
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
              className="px-4 py-2 rounded-full text-xs font-semibold bg-m3-primary text-m3-on-primary m3-state-layer m3-shape-morph cursor-pointer active:scale-95 disabled:opacity-45 disabled:cursor-default"
            >
              {requested ? 'Aguardando autorização…' : 'Abrir Ajustes do Sistema'}
            </button>
            <button
              type="button"
              onClick={() => onRequestScreenAccess?.(false)}
              className="px-4 py-2 rounded-full text-xs font-medium bg-m3-container-high hover:bg-m3-container-highest border border-m3-outline-variant/50 text-m3-on-surface m3-state-layer transition-m3 cursor-pointer"
            >
              Já autorizei — verificar
            </button>
            <button
              type="button"
              onClick={() => onRestartApp?.()}
              className="px-4 py-2 rounded-full text-xs font-medium bg-m3-surface hover:bg-m3-container-high border border-m3-outline-variant/50 text-m3-on-surface-variant hover:text-m3-on-surface transition-m3 cursor-pointer"
            >
              Reiniciar o app
            </button>
          </div>
        </div>
      ) : sources.length === 0 ? (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="rounded-2xl overflow-hidden bg-m3-container border border-m3-outline-variant/40"
            >
              <div className="aspect-video shimmer" />
              <div className="p-3">
                <div className="shimmer h-3 rounded-full w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredSources.length === 0 ? (
        <div className="rounded-2xl p-6 text-center text-xs text-m3-on-surface-variant bg-m3-container border border-m3-outline-variant/40">
          Nenhuma fonte encontrada nesta categoria. Clique em &ldquo;Atualizar fontes&rdquo; ou selecione &ldquo;Todas&rdquo;.
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3.5 max-h-[430px] overflow-y-auto pr-1">
          {filteredSources.map((source) => {
            const isSelected = selectedSource === source.id
            const isScreen = source.id.startsWith('screen:')
            return (
              <button
                key={source.id}
                type="button"
                onClick={() => onSelectSource(source.id)}
                className={`group rounded-2xl overflow-hidden text-left transition-m3 cursor-pointer active:scale-[0.99] ${
                  isSelected
                    ? 'bg-m3-container border-m3-primary'
                    : 'bg-m3-container border-m3-outline-variant/45 hover:border-m3-outline hover:bg-m3-container-high'
                }`}
                style={{
                  borderWidth: isSelected ? '1.5px' : '1px',
                  borderStyle: 'solid',
                }}
              >
                <div className="relative aspect-video overflow-hidden bg-m3-stage">
                  <img
                    src={source.thumbnail}
                    alt={source.name}
                    className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                      isSelected ? 'opacity-100' : 'opacity-90 group-hover:opacity-100'
                    }`}
                  />

                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-semibold bg-black/75 border border-white/15 text-[#E3E3E3]">
                    {isScreen ? 'Tela inteira' : 'Janela'}
                  </span>

                  {isSelected && (
                    <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-m3-primary text-m3-on-primary flex items-center justify-center shadow-md animate-scale-in">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  )}
                </div>

                <div
                  className={`px-3 py-2 flex items-center gap-2 border-t border-m3-outline-variant/35 ${
                    isSelected ? 'bg-m3-secondary-container' : 'bg-transparent'
                  }`}
                >
                  {isScreen ? (
                    <Monitor
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected
                          ? 'text-m3-on-secondary-container'
                          : 'text-m3-on-surface-variant'
                      }`}
                    />
                  ) : (
                    <AppWindow
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected
                          ? 'text-m3-on-secondary-container'
                          : 'text-m3-on-surface-variant'
                      }`}
                    />
                  )}
                  <span
                    className={`text-xs font-medium truncate ${
                      isSelected
                        ? 'text-m3-on-secondary-container font-semibold'
                        : 'text-m3-on-surface-variant group-hover:text-m3-on-surface'
                    }`}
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
