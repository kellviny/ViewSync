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
        <div className="inline-flex items-center gap-1 p-1 rounded-2xl bg-[#202025] border border-white/10">
          <button
            type="button"
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-m3 cursor-pointer ${
              filter === 'all'
                ? 'bg-[#a8c7fa] text-[#062e6f]'
                : 'text-[#9aa0a6] hover:text-[#e3e3e3] hover:bg-[#2a2a30]'
            }`}
          >
            Todas ({sources.length})
          </button>
          <button
            type="button"
            onClick={() => setFilter('screen')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-m3 cursor-pointer ${
              filter === 'screen'
                ? 'bg-[#a8c7fa] text-[#062e6f]'
                : 'text-[#9aa0a6] hover:text-[#e3e3e3] hover:bg-[#2a2a30]'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            <span>Telas ({screenCount})</span>
          </button>
          <button
            type="button"
            onClick={() => setFilter('window')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-m3 cursor-pointer ${
              filter === 'window'
                ? 'bg-[#a8c7fa] text-[#062e6f]'
                : 'text-[#9aa0a6] hover:text-[#e3e3e3] hover:bg-[#2a2a30]'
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
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-medium bg-[#202025] hover:bg-[#2a2a30] border border-white/10 text-[#a8c7fa] transition-m3 cursor-pointer disabled:opacity-60"
          >
            <RotateCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Atualizar fontes</span>
          </button>
        )}
      </div>

      {screenAccess !== 'granted' ? (
        <div className="bg-[#202025] border border-[#f28b82]/35 rounded-2xl p-5 space-y-4">
          <div className="flex items-start gap-3">
            <div className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 bg-[#f28b82]/15 border border-[#f28b82]/30 text-[#f28b82]">
              <ShieldAlert className="w-4 h-4" />
            </div>
            <div className="space-y-1.5">
              <h3 className="text-sm font-semibold text-[#e3e3e3]">
                Permissão de Gravação de Tela necessária
              </h3>
              <p className="text-xs leading-relaxed text-[#9aa0a6]">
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
              className="px-4 py-2 rounded-full text-xs font-semibold bg-[#a8c7fa] text-[#062e6f] transition-m3 cursor-pointer hover:brightness-110 active:scale-95 disabled:opacity-45 disabled:cursor-default"
            >
              {requested ? 'Aguardando autorização…' : 'Abrir Ajustes do Sistema'}
            </button>
            <button
              type="button"
              onClick={() => onRequestScreenAccess?.(false)}
              className="px-4 py-2 rounded-full text-xs font-medium bg-[#2a2a30] hover:bg-white/15 border border-white/10 text-[#e3e3e3] transition-m3 cursor-pointer"
            >
              Já autorizei — verificar
            </button>
            <button
              type="button"
              onClick={() => onRestartApp?.()}
              className="px-4 py-2 rounded-full text-xs font-medium bg-[#1a1a1e] hover:bg-[#2a2a30] border border-white/10 text-[#9aa0a6] hover:text-[#e3e3e3] transition-m3 cursor-pointer"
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
              className="rounded-2xl overflow-hidden bg-[#202025] border border-white/10"
            >
              <div className="aspect-video shimmer" />
              <div className="p-3">
                <div className="shimmer h-3 rounded-full w-3/4" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredSources.length === 0 ? (
        <div className="rounded-2xl p-6 text-center text-xs text-[#9aa0a6] bg-[#202025] border border-white/10">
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
                    ? 'bg-[#202025] border-[#a8c7fa]'
                    : 'bg-[#202025] border-white/10 hover:border-white/25 hover:bg-[#2a2a30]'
                }`}
                style={{
                  borderWidth: isSelected ? '1.5px' : '1px',
                  borderStyle: 'solid',
                }}
              >
                <div className="relative aspect-video overflow-hidden bg-[#0c0c0e]">
                  <img
                    src={source.thumbnail}
                    alt={source.name}
                    className={`w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03] ${
                      isSelected ? 'opacity-100' : 'opacity-85 group-hover:opacity-100'
                    }`}
                  />

                  <span className="absolute top-2 left-2 px-2 py-0.5 rounded-full text-[9px] font-semibold bg-[#101012] border border-white/10 text-[#e3e3e3]">
                    {isScreen ? 'Tela inteira' : 'Janela'}
                  </span>

                  {isSelected && (
                    <div className="absolute top-2 right-2 w-6 h-6 rounded-full bg-[#a8c7fa] text-[#062e6f] flex items-center justify-center shadow-md animate-scale-in">
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  )}
                </div>

                <div
                  className={`px-3 py-2 flex items-center gap-2 border-t border-white/10 ${
                    isSelected ? 'bg-[#a8c7fa]/10' : 'bg-transparent'
                  }`}
                >
                  {isScreen ? (
                    <Monitor
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? 'text-[#a8c7fa]' : 'text-[#9aa0a6]'
                      }`}
                    />
                  ) : (
                    <AppWindow
                      className={`w-3.5 h-3.5 shrink-0 ${
                        isSelected ? 'text-[#a8c7fa]' : 'text-[#9aa0a6]'
                      }`}
                    />
                  )}
                  <span
                    className={`text-xs font-medium truncate ${
                      isSelected ? 'text-[#e3e3e3]' : 'text-[#9aa0a6] group-hover:text-[#e3e3e3]'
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
