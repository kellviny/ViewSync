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
  const [captureSaved, setCaptureSaved] = useState(false)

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

  return (
    <div
      aria-hidden={!visible}
      className={`absolute bottom-[max(0.75rem,env(safe-area-inset-bottom))] left-1/2 -translate-x-1/2 z-40 select-none max-w-[95vw] transition-all duration-300 ${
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
      <div className="bg-[#1e1f22] rounded-full px-2 py-1 sm:px-3 sm:py-1.5 flex items-center gap-1 sm:gap-2 shadow-[0_4px_16px_rgba(0,0,0,0.45)] border border-white/10 max-w-full overflow-x-auto sm:overflow-visible no-scrollbar">
        {/* Chip de Status AO VIVO e Contador de Participantes */}
        <div className="flex items-center gap-1.5 px-2 sm:px-2.5 py-1 rounded-full bg-[#28292c] border border-white/10 text-xs font-medium shrink-0">
          <span
            className={`w-2 h-2 rounded-full ${
              isStreaming ? 'bg-[#46d378]' : 'bg-[#9aa0a6]'
            }`}
          />
          <span className="text-[#e3e3e3] font-semibold tracking-wide text-[10px] sm:text-[11px] hidden sm:inline">
            {isStreaming ? 'AO VIVO' : 'OFFLINE'}
          </span>

          <div className="w-px h-3 bg-white/15 hidden sm:inline ml-0.5" />

          <div
            className="flex items-center gap-1 text-[#9aa0a6] text-[11px] tabular-nums"
            title={`${viewerCount} ${viewerCount === 1 ? 'participante na sala' : 'participantes na sala'}`}
          >
            <Users className="w-3 h-3" />
            <span>{viewerCount}</span>
          </div>
        </div>

        {/* Divisor */}
        <div className="w-px h-5 bg-white/10 shrink-0" />

        {/* Botão de Chat */}
        <DockButton
          icon={<MessageSquare className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />}
          label="Chat da sala"
          onClick={() => onToggleDrawer('chat')}
          active={activeDrawer === 'chat'}
          badge={unreadChatCount > 0 && activeDrawer !== 'chat' ? unreadChatCount : undefined}
          variant="primary"
        />

        {/* Botão de Arquivos Compartilhados */}
        <DockButton
          icon={<FolderDown className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />}
          label="Materiais e Arquivos"
          onClick={() => onToggleDrawer('files')}
          active={activeDrawer === 'files'}
          badge={filesEnabled && filesCount > 0 && activeDrawer !== 'files' ? filesCount : undefined}
          variant="default"
        />

        {/* Botão de Caderno Local */}
        <DockButton
          icon={<NotebookPen className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />}
          label="Caderno Local"
          onClick={() => onToggleDrawer('notes')}
          active={activeDrawer === 'notes'}
          variant="default"
        />

        {/* Botão Captura de tela (Snapshot do Vídeo) */}
        <DockButton
          icon={
            captureSaved ? (
              <Check className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            ) : (
              <ImageDown className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />
            )
          }
          label={captureSaved ? 'Captura salva!' : 'Captura de tela'}
          onClick={handleSaveSlide}
          active={captureSaved}
          variant={captureSaved ? 'success' : 'default'}
        />

        {/* Divisor */}
        <div className="w-px h-5 bg-white/10 shrink-0" />

        {/* Botão Sair da Sessão */}
        <DockButton
          icon={<LogOut className="w-4 h-4 sm:w-[18px] sm:h-[18px]" />}
          label="Sair da Sessão"
          onClick={onLeaveRoom}
          variant="danger"
        />
      </div>
    </div>
  )
}
