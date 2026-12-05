import { AppWindow, Check, Layers, Monitor, RotateCcw, Settings, ShieldAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import type { DesktopSource } from '../../domain/models/DesktopSource'
import type { ScreenAccessStatus } from '../../infrastructure/types/window'

type SourceFilter = 'screen' | 'window' | 'all'

export type SourceSelectionGridProps = {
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
  const [requested, setRequested] = useState(false)
  const [filter, setFilter] = useState<SourceFilter>('all')

  const counts = useMemo(() => {
    const screens = sources.filter((s) => s.id.startsWith('screen:')).length
    const windows = sources.filter((s) => s.id.startsWith('window:')).length
    return {
      screen: screens,
      window: windows,
      all: sources.length,
    }
  }, [sources])

  const filteredSources = useMemo(() => {
    if (filter === 'screen') return sources.filter((s) => s.id.startsWith('screen:'))
    if (filter === 'window') return sources.filter((s) => s.id.startsWith('window:'))
    return sources
  }, [sources, filter])

  const filterTabs: { id: SourceFilter; label: string; count: number; icon: typeof Monitor }[] = [
    { id: 'screen', label: 'Telas inteiras', count: counts.screen, icon: Monitor },
    { id: 'window', label: 'Janelas', count: counts.window, icon: AppWindow },
    { id: 'all', label: 'Todas', count: counts.all, icon: Layers },
  ]

  return (
    <section aria-labelledby="source-picker-heading" className="space-y-4">
      {/* Header + Google Meet Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2
            id="source-picker-heading"
            className="text-base font-semibold tracking-tight text-[var(--m3-on-surface)]"
          >
            Escolha o que compartilhar
          </h2>
          <p className="text-xs text-[var(--m3-on-surface-variant)]">
            Selecione uma tela inteira ou janela para apresentar na rede local
          </p>
        </div>

        {screenAccess === 'granted' && (
          <div
            role="toolbar"
            aria-label="Filtrar fontes de captura"
            className="inline-flex items-center gap-1 p-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/55"
          >
            {filterTabs.map((tab) => {
              const Icon = tab.icon
              const active = filter === tab.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(tab.id)}
                  className={`m3-interactive inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium cursor-pointer ${
                    active
                      ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold'
                      : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] hover:text-[var(--m3-on-surface)]'
                  }`}
                >
                  <Icon aria-hidden="true" className="w-3.5 h-3.5" />
                  <span>{tab.label}</span>
                  <span
                    className={`px-1.5 py-0.2 rounded-full text-[10px] font-mono ${
                      active
                        ? 'bg-[var(--m3-on-primary-container)]/15 text-[var(--m3-on-primary-container)]'
                        : 'bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)]'
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {/* macOS Screen Recording Permission Card */}
      {screenAccess !== 'granted' ? (
        <div className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-warning)]/35 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-full bg-[var(--m3-warning-container)] text-[var(--m3-warning)] flex items-center justify-center shrink-0"
            >
              <ShieldAlert className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <h3 className="text-sm font-semibold text-[var(--m3-on-surface)]">
                Permissão de Gravação de Tela necessária
              </h3>
              <p className="text-xs leading-relaxed text-[var(--m3-on-surface-variant)]">
                O macOS precisa autorizar o ViewSync a capturar sua tela. Acesse{' '}
                <strong className="text-[var(--m3-on-surface)] font-medium">
                  Ajustes do Sistema › Privacidade e Segurança › Gravação de Tela
                </strong>
                , ative o ViewSync e clique em{' '}
                <strong className="text-[var(--m3-on-surface)] font-medium">
                  Reiniciar aplicativo
                </strong>{' '}
                para aplicar a autorização.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                setRequested(true)
                onRequestScreenAccess?.(true)
              }}
              disabled={requested}
              className="m3-btn-filled h-9 px-4 text-xs"
            >
              <Settings aria-hidden="true" className="w-3.5 h-3.5" />
              {requested ? 'Aguardando autorização...' : 'Abrir Ajustes do Sistema'}
            </button>

            <button
              type="button"
              onClick={() => onRequestScreenAccess?.(false)}
              className="m3-btn-tonal h-9 px-4 text-xs"
            >
              Já autorizei • Verificar
            </button>

            <button
              type="button"
              onClick={() => onRestartApp?.()}
              className="m3-interactive inline-flex items-center gap-1.5 h-9 px-4 rounded-full text-xs font-medium bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)] cursor-pointer"
            >
              <RotateCcw aria-hidden="true" className="w-3.5 h-3.5" />
              Reiniciar aplicativo
            </button>
          </div>
        </div>
      ) : sources.length === 0 ? (
        /* Loading Skeletons */
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {[...Array(6)].map((_, i) => (
            <div
              key={i}
              className="rounded-2xl overflow-hidden bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/45"
            >
              <div className="aspect-video m3-skeleton" />
              <div className="p-3.5">
                <div className="m3-skeleton h-3 rounded-full w-2/3" />
              </div>
            </div>
          ))}
        </div>
      ) : filteredSources.length === 0 ? (
        /* Empty Filter State */
        <div className="rounded-2xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/45 p-8 text-center space-y-3">
          <p className="text-sm font-medium text-[var(--m3-on-surface)]">
            Nenhuma fonte encontrada nesta categoria.
          </p>
          <button
            type="button"
            onClick={() => setFilter('all')}
            className="m3-btn-tonal h-9 px-4 text-xs"
          >
            Mostrar todas as fontes ({counts.all})
          </button>
        </div>
      ) : (
        /* Source Cards Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filteredSources.map((source) => {
            const isSelected = selectedSource === source.id
            const isWindow = source.id.startsWith('window:')
            const SourceIcon = isWindow ? AppWindow : Monitor

            return (
              <button
                key={source.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => onSelectSource(source.id)}
                className={`m3-interactive group text-left rounded-2xl overflow-hidden cursor-pointer ${
                  isSelected
                    ? 'bg-[var(--m3-surface-container-high)] ring-2 ring-[var(--m3-primary)] border border-transparent'
                    : 'bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)]/50'
                }`}
              >
                <div className="relative aspect-video bg-[var(--m3-surface-dim)] overflow-hidden">
                  <img
                    src={source.thumbnail}
                    alt={`Pré-visualização de ${source.name}`}
                    className="w-full h-full object-contain bg-[#0b0c0e]"
                  />

                  {isSelected && (
                    <div
                      aria-hidden="true"
                      className="absolute top-2.5 right-2.5 w-6 h-6 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center shadow-md"
                    >
                      <Check className="w-3.5 h-3.5 stroke-[2.5]" />
                    </div>
                  )}
                </div>

                <div className="px-3.5 py-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <SourceIcon
                      aria-hidden="true"
                      className={`w-4 h-4 shrink-0 ${
                        isSelected
                          ? 'text-[var(--m3-primary)]'
                          : 'text-[var(--m3-on-surface-variant)]'
                      }`}
                    />
                    <span
                      className={`text-xs font-medium truncate ${
                        isSelected
                          ? 'text-[var(--m3-on-surface)] font-semibold'
                          : 'text-[var(--m3-on-surface-variant)] group-hover:text-[var(--m3-on-surface)]'
                      }`}
                    >
                      {source.name}
                    </span>
                  </div>

                  <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-[var(--m3-surface-container-highest)]/70 text-[var(--m3-on-surface-variant)] shrink-0">
                    {isWindow ? 'Janela' : 'Tela'}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      )}
    </section>
  )
}
