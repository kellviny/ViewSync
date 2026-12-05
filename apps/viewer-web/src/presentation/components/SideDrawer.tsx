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
  // Caderno
  savedPins?: ChatMessage[]
  onClearPins?: () => void
}

export const SideDrawer = ({
  isOpen,
  activeResource,
  onClose,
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
      title: 'Chat da Turma',
      subtitle: viewerName ? `Participando como ${viewerName}` : 'Mensagens em tempo real',
      icon: <MessageSquare className="w-4 h-4" />,
    },
    files: {
      title: 'Materiais e Arquivos',
      subtitle: !filesEnabled
        ? studentUploadsEnabled
          ? 'Envio de atividades liberado'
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

  return (
    <aside
      className="fixed inset-x-0 bottom-0 top-12 sm:top-4 sm:bottom-4 sm:left-auto sm:right-4 w-full sm:w-96 glass-panel rounded-t-3xl sm:rounded-3xl border-t sm:border border-white/10 shadow-drawer flex flex-col z-50 overflow-hidden animate-slide-in-right select-none max-h-[calc(100dvh-3rem)] sm:max-h-none"
      aria-label={currentHeader.title}
      onClick={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      {/* Puxador visual para mobile (bottom sheet) */}
      <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mt-2.5 sm:hidden shrink-0" />

      {/* Cabeçalho dedicado ao recurso ativo (sem abas duplicadas) */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-vs-primary/15 border border-vs-primary/25 flex items-center justify-center text-vs-primary shrink-0">
            {currentHeader.icon}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white tracking-wide truncate">
              {currentHeader.title}
            </h3>
            <p className="text-[11px] text-vs-text-secondary truncate">
              {currentHeader.subtitle}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={onClose}
          title="Fechar painel"
          aria-label="Fechar painel"
          className="w-8 h-8 rounded-full bg-white/5 hover:bg-white/15 text-white/70 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Conteúdo dedicado da visualização ativa */}
      <div className="flex-1 overflow-hidden">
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
  )
}
