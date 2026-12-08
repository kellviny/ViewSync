import { useEffect } from 'react'
import { FolderDown, MessageSquare, NotebookPen, X } from 'lucide-react'
import type {
  ChatMessage,
  ChatMode,
  SharedFile,
  StudentUploadResult,
} from '../../domain/models/RoomState'
import type { DrawerResource } from './ActionDock'
import { ChatTab } from './ChatTab'
import { FilesTab } from './FilesTab'
import { NotesTab } from './NotesTab'

interface SideDrawerProps {
  isOpen: boolean
  activeResource: DrawerResource
  onClose: () => void
  mode?: 'docked' | 'overlay' | 'fullscreen-overlay'
  viewerName?: string
  currentUserIds?: string[]
  // Chat
  messages?: ChatMessage[]
  pinnedMessage?: ChatMessage | null
  chatMode?: ChatMode
  chatPaused?: boolean
  onSendMessage?: (text: string, recipient?: string) => void
  isHandRaised?: boolean
  onToggleHand?: () => void
  // Arquivos
  files?: SharedFile[]
  filesEnabled?: boolean
  serverOrigin?: string
  studentUploadsEnabled?: boolean
  maxUploadSizeMb?: number
  viewerEnrollment?: string
  onUploadStudentFile?: (file: File) => Promise<StudentUploadResult>
  downloadedFileIds?: string[]
  onMarkFileDownloaded?: (fileId: string) => void
  // Caderno
  savedPins?: ChatMessage[]
  onClearPins?: () => void
}

export const SideDrawer = ({
  isOpen,
  activeResource,
  onClose,
  mode = 'docked',
  viewerName,
  currentUserIds = [],
  messages = [],
  pinnedMessage = null,
  chatMode = 'all',
  chatPaused = false,
  onSendMessage,
  isHandRaised = false,
  onToggleHand,
  files = [],
  filesEnabled = true,
  serverOrigin,
  studentUploadsEnabled = false,
  maxUploadSizeMb = 10,
  viewerEnrollment,
  onUploadStudentFile,
  downloadedFileIds = [],
  onMarkFileDownloaded,
  savedPins,
  onClearPins,
}: SideDrawerProps) => {
  useEffect(() => {
    if (!isOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const headerConfig: Record<
    DrawerResource,
    { title: string; subtitle: string; icon: React.ReactNode }
  > = {
    chat: {
      title: 'Chat da Sala',
      subtitle: viewerName ? `Participando como ${viewerName}` : 'Mensagens em tempo real',
      icon: <MessageSquare className="w-4 h-4" />,
    },
    files: {
      title: 'Materiais e Arquivos',
      subtitle: !filesEnabled
        ? studentUploadsEnabled
          ? 'Envio de arquivos liberado'
          : 'Compartilhamento desativado'
        : `${files.length} ${files.length === 1 ? 'arquivo disponível' : 'arquivos disponíveis'}`,
      icon: <FolderDown className="w-4 h-4" />,
    },
    notes: {
      title: 'Caderno Local',
      subtitle: 'Salvo automaticamente no navegador',
      icon: <NotebookPen className="w-4 h-4" />,
    },
  }

  const currentHeader = headerConfig[activeResource]
  const isOverlayMode = mode !== 'docked'

  return (
    <>
      {/* Scrim clicável: sempre ativo em modo overlay/fullscreen, e em <= 860px no modo docked */}
      <div
        aria-hidden="true"
        onClick={(e) => {
          e.stopPropagation()
          onClose()
        }}
        className={`vs-side-drawer-backdrop ${
          isOverlayMode ? 'block' : 'min-[861px]:hidden'
        }`}
      />

      <aside
        className={`vs-side-drawer ${isOverlayMode ? 'is-overlay-sheet' : ''} select-none animate-fade-in`}
        aria-label={currentHeader.title}
        onClick={(e) => e.stopPropagation()}
        onTouchEnd={(e) => e.stopPropagation()}
      >
        {/* Puxador visual para mobile (bottom sheet) */}
        <div className="w-9 h-1 bg-m3-outline-variant rounded-full mx-auto mt-2.5 hidden max-[600px]:block shrink-0" />

        {/* Cabeçalho M3 Title Large */}
        <div className="flex items-center justify-between px-5 pt-4 pb-3.5 border-b border-m3-outline-variant/40 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-m3-secondary-container flex items-center justify-center text-m3-on-secondary-container shrink-0">
              {currentHeader.icon}
            </div>
            <div className="min-w-0">
              <h3 className="text-[22px] leading-7 font-normal text-m3-on-surface tracking-tight truncate">
                {currentHeader.title}
              </h3>
              <p className="text-xs text-m3-on-surface-variant truncate">
                {currentHeader.subtitle}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Fechar painel"
            aria-label="Fechar painel"
            className="w-9 h-9 rounded-full m3-state-layer text-m3-on-surface-variant hover:text-m3-on-surface hover:bg-m3-container flex items-center justify-center transition-colors cursor-pointer shrink-0"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Conteúdo dedicado da visualização ativa */}
        <div className="flex-1 min-h-0 overflow-hidden">
          {activeResource === 'chat' && (
            <ChatTab
              messages={messages}
              pinnedMessage={pinnedMessage}
              currentUserRole="student"
              currentUserIds={currentUserIds}
              currentUserName={viewerName}
              chatMode={chatMode}
              chatPaused={chatPaused}
              onSendMessage={(text, recipient) => onSendMessage?.(text, recipient)}
              isHandRaised={isHandRaised}
              onToggleHand={onToggleHand}
              files={files}
              filesEnabled={filesEnabled}
              serverOrigin={serverOrigin}
              downloadedFileIds={downloadedFileIds}
              onMarkFileDownloaded={onMarkFileDownloaded}
            />
          )}

          {activeResource === 'files' && (
            <FilesTab
              files={files}
              filesEnabled={filesEnabled}
              serverOrigin={serverOrigin}
              studentUploadsEnabled={studentUploadsEnabled}
              maxUploadSizeMb={maxUploadSizeMb}
              viewerName={viewerName}
              viewerEnrollment={viewerEnrollment}
              onUploadStudentFile={onUploadStudentFile}
              downloadedFileIds={downloadedFileIds}
              onMarkFileDownloaded={onMarkFileDownloaded}
            />
          )}

          {activeResource === 'notes' && (
            <NotesTab
              savedPins={savedPins}
              viewerName={viewerName}
              onClearPins={onClearPins}
            />
          )}
        </div>
      </aside>
    </>
  )
}
