import { useCallback, useEffect, useRef, useState } from 'react'
import {
  Check,
  ChevronDown,
  ChevronUp,
  FolderDown,
  ImageDown,
  LogOut,
  MessageSquare,
  NotebookPen,
} from 'lucide-react'
import { DockButton } from './DockButton'
import { ThemeSwitcher } from './ThemeSwitcher'

export type DrawerResource = 'chat' | 'files' | 'notes'

interface ActionDockProps {
  variant?: 'bar' | 'fullscreen'
  isStreaming: boolean
  viewerCount: number
  viewerName?: string
  activeDrawer: DrawerResource | null
  onToggleDrawer: (resource: DrawerResource) => void
  onSaveSlide: () => boolean | void
  unreadChatCount?: number
  filesCount?: number
  filesEnabled?: boolean
  onLeaveRoom: () => void
  visible?: boolean
  onHoverChange?: (hovered: boolean) => void
}

export const ActionDock = ({
  variant = 'bar',
  isStreaming,
  viewerCount,
  viewerName,
  activeDrawer,
  onToggleDrawer,
  onSaveSlide,
  unreadChatCount = 0,
  filesCount = 0,
  filesEnabled = true,
  onLeaveRoom,
  visible = true,
  onHoverChange,
}: ActionDockProps) => {
  const [captureSaved, setCaptureSaved] = useState(false)
  const [canScrollUp, setCanScrollUp] = useState(false)
  const [canScrollDown, setCanScrollDown] = useState(false)
  const railScrollRef = useRef<HTMLDivElement | null>(null)

  const syncRailScrollIndicators = useCallback(() => {
    const el = railScrollRef.current
    if (!el) return
    const hasOverflow = el.scrollHeight > el.clientHeight + 4
    if (!hasOverflow) {
      setCanScrollUp(false)
      setCanScrollDown(false)
      return
    }
    setCanScrollUp(el.scrollTop > 4)
    setCanScrollDown(el.scrollTop + el.clientHeight < el.scrollHeight - 4)
  }, [])

  useEffect(() => {
    if (variant !== 'bar') return
    const el = railScrollRef.current
    if (!el) return

    syncRailScrollIndicators()

    const handleScroll = () => syncRailScrollIndicators()
    el.addEventListener('scroll', handleScroll, { passive: true })
    window.addEventListener('resize', syncRailScrollIndicators)

    const observer =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => syncRailScrollIndicators())
        : null
    observer?.observe(el)

    return () => {
      el.removeEventListener('scroll', handleScroll)
      window.removeEventListener('resize', syncRailScrollIndicators)
      observer?.disconnect()
    }
  }, [variant, syncRailScrollIndicators, filesEnabled, filesCount, unreadChatCount])

  const scrollRailBy = (delta: number) => {
    const el = railScrollRef.current
    if (!el) return
    el.scrollBy({ top: delta, behavior: 'smooth' })
  }

  useEffect(() => {
    if (!captureSaved) return
    const timer = setTimeout(() => setCaptureSaved(false), 1600)
    return () => clearTimeout(timer)
  }, [captureSaved])

  const handleSaveSlide = () => {
    const saved = onSaveSlide()
    if (saved !== false) {
      setCaptureSaved(true)
    }
  }

  if (variant === 'fullscreen') {
    return (
      <div
        aria-hidden={!visible}
        className={`select-none transition-[opacity,transform] duration-200 ${
          visible
            ? 'opacity-100 translate-y-0 pointer-events-auto'
            : 'opacity-0 translate-y-2 pointer-events-none [&_*]:!pointer-events-none'
        }`}
        onPointerEnter={(e) => {
          if (e.pointerType !== 'touch') {
            onHoverChange?.(true)
          }
        }}
        onPointerLeave={(e) => {
          if (e.pointerType !== 'touch') {
            onHoverChange?.(false)
          }
        }}
        onClick={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
      >
        <div className="bg-[#1b1b1e]/95 border border-white/10 rounded-full px-2.5 py-1.5 flex items-center gap-1.5 shadow-[0_8px_28px_rgba(0,0,0,0.5)]">
          <DockButton
            icon={<MessageSquare className="w-4 h-4" />}
            label="Chat"
            onClick={() => onToggleDrawer('chat')}
            active={activeDrawer === 'chat'}
            badge={unreadChatCount > 0 && activeDrawer !== 'chat' ? unreadChatCount : undefined}
            badgeTone="danger"
            variant="primary"
            inFullscreen
          />

          <DockButton
            icon={<FolderDown className="w-4 h-4" />}
            label="Arquivos"
            onClick={() => onToggleDrawer('files')}
            active={activeDrawer === 'files'}
            badge={filesEnabled && filesCount > 0 && activeDrawer !== 'files' ? filesCount : undefined}
            badgeTone="neutral"
            variant="default"
            inFullscreen
          />

          <DockButton
            icon={<NotebookPen className="w-4 h-4" />}
            label="Caderno"
            onClick={() => onToggleDrawer('notes')}
            active={activeDrawer === 'notes'}
            variant="default"
            inFullscreen
          />

          <DockButton
            icon={captureSaved ? <Check className="w-4 h-4" /> : <ImageDown className="w-4 h-4" />}
            label={captureSaved ? 'Captura salva!' : 'Captura de tela'}
            onClick={handleSaveSlide}
            active={captureSaved}
            variant={captureSaved ? 'success' : 'default'}
            inFullscreen
          />

          <div className="w-px h-5 bg-white/15 mx-0.5 shrink-0" />

          <div className="relative group flex items-center justify-center shrink-0">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onLeaveRoom()
              }}
              aria-label="Sair"
              title="Sair da Sessão"
              className="w-11 h-9 rounded-full bg-m3-danger text-m3-on-danger m3-state-layer flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
            >
              <LogOut className="w-4 h-4" />
            </button>
            <div className="hidden sm:block absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-[#202124] border border-white/10 text-white text-xs font-medium whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 shadow-md z-50">
              Sair
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <footer
      className="vs-control-bar"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Esquerda: Chip Ao vivo • N + Nome do Participante */}
      <div className="vs-bar-left">
        <div
          className={`inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-full text-xs font-medium shrink-0 ${
            isStreaming
              ? 'bg-m3-tertiary-container text-m3-on-tertiary-container'
              : 'bg-m3-container-high text-m3-on-surface-variant'
          }`}
          title={`${viewerCount} ${viewerCount === 1 ? 'participante na sala' : 'participantes na sala'}`}
        >
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              isStreaming ? 'bg-m3-tertiary' : 'bg-m3-outline'
            }`}
          />
          <span className="vs-landscape-hide font-semibold tracking-wide text-[11px] sm:text-xs">
            {isStreaming ? 'Ao vivo' : 'Offline'}
          </span>
          <span className="vs-landscape-hide opacity-60">•</span>
          <span className="tabular-nums font-semibold text-[11px] sm:text-xs">
            {viewerCount}
          </span>
        </div>

        {viewerName && (
          <>
            <div className="hidden md:block w-px h-4 bg-m3-outline-variant shrink-0 vs-landscape-hide" />
            <span className="hidden md:inline text-sm font-medium text-m3-on-surface truncate max-w-[180px] vs-landscape-hide">
              {viewerName}
            </span>
          </>
        )}
      </div>

      {/* Área rolável em rail paisagem no mobile (display:contents fora de landscape) */}
      <div className="vs-rail-scroll-wrap">
        {canScrollUp && (
          <div className="hidden vs-landscape-only pointer-events-none absolute top-0 inset-x-0 z-10 flex-col items-center justify-start pt-0.5 pb-2 bg-gradient-to-b from-m3-bg via-m3-bg/90 to-transparent">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                scrollRailBy(-96)
              }}
              aria-label="Rolar ações para cima"
              title="Rolar para cima"
              className="pointer-events-auto w-7 h-5 rounded-full bg-m3-container-high border border-m3-outline-variant/60 text-m3-on-surface flex items-center justify-center shadow-sm cursor-pointer active:scale-95"
            >
              <ChevronUp className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        <div ref={railScrollRef} className="vs-rail-scroll no-scrollbar">
          {/* Centro: Botões de Ação M3 Expressive + Pill Vermelho Google Meet */}
          <div className="vs-bar-center">
            <DockButton
              icon={<MessageSquare className="w-[18px] h-[18px]" />}
              label="Chat da sala"
              onClick={() => onToggleDrawer('chat')}
              active={activeDrawer === 'chat'}
              badge={unreadChatCount > 0 && activeDrawer !== 'chat' ? unreadChatCount : undefined}
              badgeTone="danger"
              variant="primary"
            />

            <DockButton
              icon={<FolderDown className="w-[18px] h-[18px]" />}
              label="Materiais e Arquivos"
              onClick={() => onToggleDrawer('files')}
              active={activeDrawer === 'files'}
              badge={filesEnabled && filesCount > 0 && activeDrawer !== 'files' ? filesCount : undefined}
              badgeTone="neutral"
              variant="default"
            />

            <DockButton
              icon={<NotebookPen className="w-[18px] h-[18px]" />}
              label="Caderno Local"
              onClick={() => onToggleDrawer('notes')}
              active={activeDrawer === 'notes'}
              variant="default"
            />

            <DockButton
              icon={
                captureSaved ? (
                  <Check className="w-[18px] h-[18px]" />
                ) : (
                  <ImageDown className="w-[18px] h-[18px]" />
                )
              }
              label={captureSaved ? 'Captura salva!' : 'Captura de tela'}
              onClick={handleSaveSlide}
              active={captureSaved}
              variant={captureSaved ? 'success' : 'default'}
            />

            <div className="w-px h-6 bg-m3-outline-variant mx-0.5 shrink-0 vs-divider-rail" />

            <div className="relative group flex items-center justify-center shrink-0">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation()
                  onLeaveRoom()
                }}
                aria-label="Sair da Sessão"
                title="Sair da Sessão"
                className="w-10 h-10 sm:w-[58px] sm:h-11 rounded-full bg-m3-danger text-m3-on-danger m3-state-layer flex items-center justify-center cursor-pointer active:scale-95 transition-transform"
              >
                <LogOut className="w-[18px] h-[18px]" />
              </button>

              <div className="hidden sm:block absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-m3-container-highest border border-m3-outline-variant/50 text-m3-on-surface text-xs font-medium whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 shadow-md z-50">
                Sair da Sessão
              </div>
            </div>
          </div>

          {/* Direita: Seletor de Aparência M3 */}
          <div className="vs-bar-right">
            <ThemeSwitcher menuPlacement="top" align="right" compact />
          </div>
        </div>

        {canScrollDown && (
          <div className="hidden vs-landscape-only pointer-events-none absolute bottom-0 inset-x-0 z-10 flex-col items-center justify-end pb-0.5 pt-3 bg-gradient-to-t from-m3-bg via-m3-bg/90 to-transparent">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                scrollRailBy(96)
              }}
              aria-label="Ver mais opções abaixo"
              title="Mais opções"
              className="pointer-events-auto w-7 h-5 rounded-full bg-m3-container-high border border-m3-outline-variant/60 text-m3-on-surface flex items-center justify-center shadow-sm cursor-pointer active:scale-95"
            >
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
          </div>
        )}
      </div>
    </footer>
  )
}
