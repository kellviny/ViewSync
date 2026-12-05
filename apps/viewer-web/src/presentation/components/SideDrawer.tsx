'use client'

import { useEffect, useState, type ReactNode } from 'react'
import {
  GraduationCap,
  Info,
  Keyboard,
  Radio,
  ShieldCheck,
  UserRound,
  UserRoundPen,
  Users,
  Wifi,
  X,
} from 'lucide-react'

export type SideDrawerTabId = 'details' | 'chat' | 'files' | 'notes'

export type SideDrawerTab = {
  id: SideDrawerTabId
  label: string
  icon: ReactNode
  badgeCount?: number
  content: ReactNode
}

export type SideDrawerProps = {
  isOpen: boolean
  isConnected: boolean
  isStreaming: boolean
  isInstitutional: boolean
  connectedCount: number
  networkName?: string
  viewerName?: string
  viewerEnrollment?: string
  /** Abas extras para Fase 3 (Chat, Arquivos, Notas) */
  extraTabs?: SideDrawerTab[]
  activeTab?: SideDrawerTabId
  onTabChange?: (tabId: SideDrawerTabId) => void
  onSwitchIdentity: () => void
  onClose: () => void
}

export const SideDrawer = ({
  isOpen,
  isConnected,
  isStreaming,
  isInstitutional,
  connectedCount,
  networkName,
  viewerName,
  viewerEnrollment,
  extraTabs = [],
  activeTab,
  onTabChange,
  onSwitchIdentity,
  onClose,
}: SideDrawerProps) => {
  const [internalTab, setInternalTab] = useState<SideDrawerTabId>('details')
  const [isMobileOverlay, setIsMobileOverlay] = useState(false)

  const selectedTab = activeTab ?? internalTab
  const handleSelectTab = (tabId: SideDrawerTabId) => {
    setInternalTab(tabId)
    onTabChange?.(tabId)
  }

  // Sincroniza semântica dialog vs sidebar conforme breakpoint (Modern Web Guidance: navigation-drawer)
  useEffect(() => {
    const mql = window.matchMedia('(max-width: 767px)')
    const syncLayoutMode = () => setIsMobileOverlay(mql.matches)
    syncLayoutMode()
    mql.addEventListener('change', syncLayoutMode)
    return () => mql.removeEventListener('change', syncLayoutMode)
  }, [])

  // Fecha o painel com Escape quando aberto
  useEffect(() => {
    if (!isOpen) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !document.fullscreenElement) {
        event.stopPropagation()
        onClose()
      }
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const detailsContent = (
    <div className="space-y-3.5">
      {/* Status da Transmissão */}
      <section
        aria-label="Status da transmissão"
        className="rounded-2xl bg-[var(--m3-surface-container-high)] p-4 space-y-2.5 border border-[var(--m3-outline-variant)]/40"
      >
        <div className="flex items-center justify-between gap-2">
          <span className="text-xs font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
            <Radio className="w-3.5 h-3.5 text-[var(--m3-live)]" aria-hidden="true" />
            <span>Status da transmissão</span>
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[var(--m3-live-container)] text-[var(--m3-live)]">
            <span className="w-1.5 h-1.5 rounded-full bg-[var(--m3-live)]" aria-hidden="true" />
            <span>{isStreaming ? 'Ao vivo' : 'Em espera'}</span>
          </span>
        </div>

        <div className="flex items-center justify-between text-xs pt-1 border-t border-[var(--m3-outline-variant)]/35">
          <span className="text-[var(--m3-on-surface-variant)] inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
            <span>Participantes na sala</span>
          </span>
          <span className="font-semibold text-[var(--m3-on-surface)] tabular-nums">
            {connectedCount}
          </span>
        </div>
      </section>

      {/* Rede Local & Modo */}
      <section
        aria-label="Rede local"
        className="rounded-2xl bg-[var(--m3-surface-container-high)] p-4 space-y-2.5 border border-[var(--m3-outline-variant)]/40"
      >
        <span className="text-xs font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
          <Wifi className="w-3.5 h-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
          <span>Rede local (LAN)</span>
        </span>

        <div className="space-y-1.5 text-xs">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--m3-on-surface-variant)]">Rede conectada</span>
            <span className="font-medium text-[var(--m3-on-surface)] truncate max-w-[170px]">
              {networkName || 'Rede Local'}
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--m3-on-surface-variant)]">Modo da sala</span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--m3-primary)]">
              {isInstitutional && <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />}
              <span>{isInstitutional ? 'Institucional' : 'Padrão'}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-[var(--m3-on-surface-variant)]">Conexão SFU</span>
            <span className="inline-flex items-center gap-1 font-medium text-[var(--m3-on-surface)]">
              <ShieldCheck
                className={`w-3.5 h-3.5 ${
                  isConnected ? 'text-[var(--m3-live)]' : 'text-[var(--m3-warning)]'
                }`}
                aria-hidden="true"
              />
              <span>{isConnected ? '100% Local Offline' : 'Reconectando'}</span>
            </span>
          </div>
        </div>
      </section>

      {/* Sua Identificação */}
      <section
        aria-label="Sua identificação"
        className="rounded-2xl bg-[var(--m3-surface-container-high)] p-4 space-y-3 border border-[var(--m3-outline-variant)]/40"
      >
        <span className="text-xs font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
          <UserRound className="w-3.5 h-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
          <span>Sua identificação</span>
        </span>

        <div className="space-y-1">
          <p className="text-sm font-semibold text-[var(--m3-on-surface)] break-words">
            {viewerName || 'Participante'}
          </p>
          {isInstitutional && viewerEnrollment && (
            <p className="text-xs font-mono text-[var(--m3-primary)]">{viewerEnrollment}</p>
          )}
        </div>

        <button
          type="button"
          onClick={onSwitchIdentity}
          className="m3-btn-tonal w-full min-h-11 rounded-full text-xs font-semibold bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-highest)] border border-[var(--m3-outline-variant)]/60"
        >
          <UserRoundPen className="w-4 h-4 text-[var(--m3-primary)]" aria-hidden="true" />
          <span>Trocar identificação</span>
        </button>
      </section>

      {/* Atalhos Rápidos */}
      <section
        aria-label="Atalhos de teclado"
        className="rounded-2xl bg-[var(--m3-surface-container-low)] p-4 space-y-2 border border-[var(--m3-outline-variant)]/40"
      >
        <span className="text-xs font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1.5">
          <Keyboard className="w-3.5 h-3.5 text-[var(--m3-primary)]" aria-hidden="true" />
          <span>Atalhos rápidos</span>
        </span>

        <div className="flex items-center justify-between text-xs text-[var(--m3-on-surface-variant)]">
          <span>Alternar tela cheia</span>
          <kbd className="px-2 py-0.5 rounded-md bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] font-mono text-[11px] border border-[var(--m3-outline-variant)]/60">
            F
          </kbd>
        </div>

        <div className="flex items-center justify-between text-xs text-[var(--m3-on-surface-variant)]">
          <span>Fechar painel lateral</span>
          <kbd className="px-2 py-0.5 rounded-md bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] font-mono text-[11px] border border-[var(--m3-outline-variant)]/60">
            Esc
          </kbd>
        </div>
      </section>
    </div>
  )

  const allTabs: SideDrawerTab[] = [
    {
      id: 'details',
      label: 'Detalhes',
      icon: <Info className="w-4 h-4" aria-hidden="true" />,
      content: detailsContent,
    },
    ...extraTabs,
  ]

  const currentTabObj = allTabs.find((tab) => tab.id === selectedTab) ?? allTabs[0]

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-black/60 p-2.5 md:static md:z-auto md:bg-transparent md:p-0 md:py-3 md:pr-3 shrink-0"
      onClick={(event) => {
        if (event.target === event.currentTarget) {
          onClose()
        }
      }}
    >
      <aside
        id="room-side-drawer"
        role={isMobileOverlay ? 'dialog' : 'complementary'}
        aria-modal={isMobileOverlay ? true : undefined}
        aria-label="Detalhes e ferramentas da sala"
        className="w-full sm:w-[340px] h-full rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/40 flex flex-col overflow-hidden shadow-2xl m3-drawer-enter"
      >
        {/* Header */}
        <div className="px-5 py-3.5 flex items-center justify-between gap-2 border-b border-[var(--m3-outline-variant)]/35 shrink-0">
          <h2 className="text-base font-semibold text-[var(--m3-on-surface)] tracking-tight truncate">
            {allTabs.length > 1 ? currentTabObj.label : 'Detalhes da sala'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar painel lateral"
            title="Fechar (Esc)"
            className="min-w-11 min-h-11 rounded-full inline-flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] hover:text-[var(--m3-on-surface)] cursor-pointer"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        </div>

        {/* Estrutura de abas pronta para Chat / Arquivos / Notas na Fase 3 */}
        {allTabs.length > 1 && (
          <div
            role="tablist"
            aria-label="Seções do painel lateral"
            className="px-3 pt-2.5 pb-2 flex items-center gap-1.5 border-b border-[var(--m3-outline-variant)]/30 overflow-x-auto shrink-0"
          >
            {allTabs.map((tab) => {
              const isSelected = tab.id === currentTabObj.id
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  id={`drawer-tab-${tab.id}`}
                  aria-selected={isSelected}
                  aria-controls={`drawer-panel-${tab.id}`}
                  onClick={() => handleSelectTab(tab.id)}
                  className={`min-h-10 px-3.5 rounded-full inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer shrink-0 ${
                    isSelected
                      ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
                      : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)]'
                  }`}
                >
                  {tab.icon}
                  <span>{tab.label}</span>
                  {typeof tab.badgeCount === 'number' && tab.badgeCount > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--m3-primary)] text-[var(--m3-on-primary)] leading-none">
                      {tab.badgeCount}
                    </span>
                  )}
                </button>
              )
            })}
          </div>
        )}

        {/* Active Tab Content */}
        <div
          id={`drawer-panel-${currentTabObj.id}`}
          role={allTabs.length > 1 ? 'tabpanel' : undefined}
          aria-labelledby={allTabs.length > 1 ? `drawer-tab-${currentTabObj.id}` : undefined}
          className="flex-1 min-h-0 overflow-y-auto p-4"
        >
          {currentTabObj.content}
        </div>
      </aside>
    </div>
  )
}
