'use client'

import { useEffect, useRef, useState, type ReactNode } from 'react'
import { Info, Maximize2, Minimize2, PhoneOff, Users } from 'lucide-react'

export type ActionDockControl = {
  id: string
  label: string
  title?: string
  icon: ReactNode
  onClick: () => void
  /** Define boolean APENAS para botões de alternância (toggle). Omitir para ações únicas. */
  isPressed?: boolean
  badgeCount?: number
  ariaControls?: string
}

export type ActionDockProps = {
  connectedCount: number
  networkName?: string
  isFullScreen: boolean
  isDrawerOpen: boolean
  statusMessage?: string
  /** Controles modulares prontos para Fase 3 (Levantar Mão, Capturar Slide, Chat, Arquivos, Notas) */
  extraControls?: ActionDockControl[]
  extensionSlot?: ReactNode
  onToggleFullScreen: () => void
  onToggleDrawer: () => void
  onLeaveRoom: () => void
}

const formatClock = (): string =>
  new Date().toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
  })

export const ActionDock = ({
  connectedCount,
  networkName,
  isFullScreen,
  isDrawerOpen,
  statusMessage = '',
  extraControls = [],
  extensionSlot,
  onToggleFullScreen,
  onToggleDrawer,
  onLeaveRoom,
}: ActionDockProps) => {
  const [clock, setClock] = useState<string>(() => formatClock())
  const toolbarRef = useRef<HTMLDivElement | null>(null)
  const hasExtensionSlot = Boolean(extensionSlot)

  // Relógio ao vivo (HH:mm) estilo Google Meet
  useEffect(() => {
    const timer = setInterval(() => {
      setClock(formatClock())
    }, 15_000)
    return () => clearInterval(timer)
  }, [])

  // Fallback roving-tabindex apenas quando `focusgroup` nativo ainda não existe no navegador
  useEffect(() => {
    const bar = toolbarRef.current
    if (!bar || 'focusGroup' in HTMLElement.prototype) return

    const getButtons = () =>
      Array.from(bar.querySelectorAll<HTMLButtonElement>('button:not(:disabled)'))

    const syncInitialTabOrder = () => {
      const items = getButtons()
      if (!items.length) return
      const currentActive = items.find((btn) => btn.tabIndex === 0) ?? items[0]
      items.forEach((btn) => {
        btn.tabIndex = btn === currentActive ? 0 : -1
      })
    }

    syncInitialTabOrder()

    const onFocusIn = (event: FocusEvent) => {
      const items = getButtons()
      const target = event.target as HTMLButtonElement | null
      if (target && items.includes(target)) {
        items.forEach((btn) => {
          btn.tabIndex = btn === target ? 0 : -1
        })
      }
    }

    const onKeyDown = (event: KeyboardEvent) => {
      const items = getButtons()
      if (!items.length) return
      const currentIndex = items.indexOf(document.activeElement as HTMLButtonElement)
      if (currentIndex === -1) return

      const rtl = getComputedStyle(bar).direction === 'rtl'
      const stepMap: Record<string, number> = {
        ArrowRight: rtl ? -1 : 1,
        ArrowLeft: rtl ? 1 : -1,
      }

      let nextIndex: number | null = null
      if (event.key in stepMap) {
        nextIndex = (currentIndex + stepMap[event.key] + items.length) % items.length
      } else if (event.key === 'Home') {
        nextIndex = 0
      } else if (event.key === 'End') {
        nextIndex = items.length - 1
      }

      if (nextIndex !== null) {
        event.preventDefault()
        items.forEach((btn, idx) => {
          btn.tabIndex = idx === nextIndex ? 0 : -1
        })
        items[nextIndex]?.focus()
      }
    }

    bar.addEventListener('focusin', onFocusIn)
    bar.addEventListener('keydown', onKeyDown)
    return () => {
      bar.removeEventListener('focusin', onFocusIn)
      bar.removeEventListener('keydown', onKeyDown)
    }
  }, [extraControls.length, hasExtensionSlot])

  return (
    <footer className="shrink-0 px-3 sm:px-5 py-2.5 bg-[var(--m3-surface)] border-t border-[var(--m3-outline-variant)]/30">
      <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr] items-center gap-3">
        {/* Left (Desktop): Live Clock + Room/Network Label */}
        <div className="hidden md:flex items-center gap-3 min-w-0">
          <time
            className="text-sm font-medium text-[var(--m3-on-surface)] tabular-nums shrink-0"
            aria-label={`Horário local ${clock}`}
          >
            {clock}
          </time>
          <span
            aria-hidden="true"
            className="h-4 border-l border-[var(--m3-outline-variant)] shrink-0"
          />
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-2 h-2 rounded-full bg-[var(--m3-live)] shrink-0" aria-hidden="true" />
            <span className="text-sm text-[var(--m3-on-surface-variant)] truncate">
              {networkName || 'Sala de Aula Local'}
            </span>
          </div>
        </div>

        {/* Center: Accessible Google Meet Action Toolbar */}
        <div className="flex items-center justify-center gap-2 sm:gap-2.5 flex-wrap">
          {/* Live Viewers Chip (informative status outside composite button tab order) */}
          <div
            className="inline-flex items-center gap-2 min-h-11 px-3.5 rounded-full bg-[var(--m3-surface-container)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)]/50 text-xs font-medium"
            aria-label={`${connectedCount} ${
              connectedCount === 1 ? 'participante conectado' : 'participantes conectados'
            }`}
            title={`${connectedCount} na sala`}
          >
            <span className="w-2 h-2 rounded-full bg-[var(--m3-live)]" aria-hidden="true" />
            <Users className="w-4 h-4 text-[var(--m3-on-surface-variant)]" aria-hidden="true" />
            <span className="tabular-nums font-semibold text-[var(--m3-on-surface)]">
              {connectedCount}
            </span>
            <span className="hidden lg:inline">na sala</span>
          </div>

          <div
            ref={toolbarRef}
            role="toolbar"
            aria-label="Controles da sala"
            aria-controls="viewer-video-stage"
            {...({ focusgroup: 'toolbar wrap' } as Record<string, string>)}
            className="inline-flex items-center gap-2 overflow-x-auto max-w-full"
          >
            {/* Grupo 1: Visualização e Painel */}
            <div role="group" aria-label="Visualização e detalhes" className="inline-flex items-center gap-2">
              <button
                type="button"
                onClick={onToggleFullScreen}
                aria-pressed={isFullScreen}
                aria-label="Tela cheia (atalho F)"
                title="Tela cheia (F)"
                className="m3-icon-btn min-w-11 min-h-11"
              >
                {isFullScreen ? (
                  <Minimize2 className="w-5 h-5" aria-hidden="true" />
                ) : (
                  <Maximize2 className="w-5 h-5" aria-hidden="true" />
                )}
              </button>

              <button
                type="button"
                onClick={onToggleDrawer}
                aria-pressed={isDrawerOpen}
                aria-controls="room-side-drawer"
                aria-label="Detalhes da sala"
                title="Detalhes da sala"
                className="m3-icon-btn min-w-11 min-h-11"
              >
                <Info className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>

            {/* Grupo Opcional Fase 3: Interatividade (Levantar Mão, Captura, Chat, Arquivos, Notas) */}
            {(extraControls.length > 0 || Boolean(extensionSlot)) && (
              <>
                <span
                  role="separator"
                  aria-orientation="vertical"
                  className="h-7 mx-0.5 border-l border-[var(--m3-outline-variant)]"
                />
                <div role="group" aria-label="Ferramentas da aula" className="inline-flex items-center gap-2">
                  {extraControls.map((ctrl) => (
                    <button
                      key={ctrl.id}
                      type="button"
                      onClick={ctrl.onClick}
                      aria-label={ctrl.label}
                      title={ctrl.title ?? ctrl.label}
                      aria-controls={ctrl.ariaControls}
                      {...(typeof ctrl.isPressed === 'boolean'
                        ? { 'aria-pressed': ctrl.isPressed }
                        : {})}
                      className="m3-icon-btn min-w-11 min-h-11 relative"
                    >
                      {ctrl.icon}
                      {typeof ctrl.badgeCount === 'number' && ctrl.badgeCount > 0 && (
                        <span
                          aria-hidden="true"
                          className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[var(--m3-primary)] text-[var(--m3-on-primary)] leading-none"
                        >
                          {ctrl.badgeCount}
                        </span>
                      )}
                    </button>
                  ))}
                  {extensionSlot}
                </div>
              </>
            )}

            <span
              role="separator"
              aria-orientation="vertical"
              className="h-7 mx-0.5 border-l border-[var(--m3-outline-variant)]"
            />

            {/* Grupo Final: Sessão (Ação única — sem aria-pressed) */}
            <div role="group" aria-label="Sessão" className="inline-flex items-center">
              <button
                type="button"
                onClick={onLeaveRoom}
                aria-label="Sair da sala"
                title="Sair da sala e voltar à identificação"
                className="m3-hangup-btn min-w-11 min-h-11 h-11 px-5 rounded-full bg-[#ea4335] hover:bg-[#d93025] text-white"
              >
                <PhoneOff className="w-4 h-4" aria-hidden="true" />
                <span className="hidden sm:inline">Sair da sala</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right (Desktop): Keyboard Shortcut Pill for Symmetry */}
        <div className="hidden md:flex items-center justify-end gap-2 min-w-0">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs text-[var(--m3-on-surface-variant)] bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/40">
            <span>Tela cheia</span>
            <kbd className="px-1.5 py-0.5 rounded-md bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] font-mono text-[11px] border border-[var(--m3-outline-variant)]/60">
              F
            </kbd>
          </span>
        </div>
      </div>

      {/* Região de status acessível sempre presente fora de role="toolbar" */}
      <p role="status" aria-live="polite" className="sr-only">
        {statusMessage}
      </p>
    </footer>
  )
}
