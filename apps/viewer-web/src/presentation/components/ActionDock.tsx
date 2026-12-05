import { useEffect, useState } from 'react'
import {
  Check,
  FolderDown,
  ImageDown,
  LogOut,
  MessageSquare,
  NotebookPen,
  Users,
} from 'lucide-react'
import { DockButton } from './DockButton'

export type DrawerResource = 'chat' | 'files' | 'notes'

interface ActionDockProps {
  isStreaming: boolean
  viewerCount: number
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
  isStreaming,
  viewerCount,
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
  const [slideSaved, setSlideSaved] = useState(false)

  useEffect(() => {
    if (!slideSaved) return
    const timer = setTimeout(() => setSlideSaved(false), 1600)
    return () => clearTimeout(timer)
  }, [slideSaved])

  const handleSaveSlide = () => {
    const saved = onSaveSlide()
    if (saved !== false) {
      setSlideSaved(true)
    }
  }

  return (
    <div
      aria-hidden={!visible}
      className={`absolute bottom-3 sm:bottom-6 left-1/2 -translate-x-1/2 z-40 select-none max-w-[95vw] transition-all duration-300 ${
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
      <div className="glass-dock rounded-full px-2 py-1.5 sm:px-3.5 sm:py-2 flex items-center gap-1.5 sm:gap-2.5 shadow-dock border border-white/10 max-w-full overflow-x-auto sm:overflow-visible no-scrollbar">
        {/* Chip de Status AO VIVO e Contador de Espectadores */}
        <div className="flex items-center gap-1.5 sm:gap-2 px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-full bg-white/5 border border-white/10 text-xs font-medium shrink-0">
          <span
            className={`w-2 h-2 rounded-full ${
              isStreaming ? 'bg-vs-live animate-pulse' : 'bg-white/40'
            }`}
          />
          <span className="text-white font-semibold tracking-wide text-[10px] sm:text-[11px] hidden sm:inline">
            {isStreaming ? 'AO VIVO' : 'OFFLINE'}
          </span>

          <div className="w-px h-3 bg-white/20 hidden sm:inline ml-0.5" />

          <div
            className="flex items-center gap-1 text-vs-text-secondary text-[11px] tabular-nums"
            title={`${viewerCount} ${viewerCount === 1 ? 'espectador na sala' : 'espectadores na sala'}`}
          >
            <Users className="w-3 h-3" />
            <span>{viewerCount}</span>
          </div>
        </div>

        {/* Divisor */}
        <div className="w-px h-5 bg-white/10 shrink-0" />

        {/* Botão de Chat */}
        <DockButton
          icon={<MessageSquare className="w-5 h-5" />}
          label="Chat da turma"
          onClick={() => onToggleDrawer('chat')}
          active={activeDrawer === 'chat'}
          badge={unreadChatCount > 0 && activeDrawer !== 'chat' ? unreadChatCount : undefined}
          variant="primary"
        />

        {/* Botão de Arquivos Compartilhados */}
        <DockButton
          icon={<FolderDown className="w-5 h-5" />}
          label="Materiais e Arquivos"
          onClick={() => onToggleDrawer('files')}
          active={activeDrawer === 'files'}
          badge={filesEnabled && filesCount > 0 && activeDrawer !== 'files' ? filesCount : undefined}
          variant="default"
        />

        {/* Botão de Caderno Local */}
        <DockButton
          icon={<NotebookPen className="w-5 h-5" />}
          label="Caderno Local"
          onClick={() => onToggleDrawer('notes')}
          active={activeDrawer === 'notes'}
          variant="default"
        />

        {/* Botão Salvar Slide (Snapshot do Vídeo) */}
        <DockButton
          icon={slideSaved ? <Check className="w-5 h-5" /> : <ImageDown className="w-5 h-5" />}
          label={slideSaved ? 'Slide salvo!' : 'Salvar Slide (.png)'}
          onClick={handleSaveSlide}
          active={slideSaved}
          variant={slideSaved ? 'success' : 'default'}
        />

        {/* Divisor */}
        <div className="w-px h-5 bg-white/10 shrink-0" />

        {/* Botão Sair da Aula */}
        <DockButton
          icon={<LogOut className="w-5 h-5" />}
          label="Sair da Aula"
          onClick={onLeaveRoom}
          variant="danger"
        />
      </div>
    </div>
  )
}
