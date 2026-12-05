import { useEffect } from 'react'
import { FolderDown, HardDriveDownload, MessageSquare, X } from 'lucide-react'
import type { DrawerResource } from './ActionDock'

interface SideDrawerProps {
  isOpen: boolean
  activeResource: DrawerResource
  onClose: () => void
  viewerName?: string
}

export const SideDrawer = ({
  isOpen,
  activeResource,
  onClose,
  viewerName,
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

  const isChat = activeResource === 'chat'

  return (
    <aside
      className="fixed inset-x-0 bottom-0 top-12 sm:top-4 sm:bottom-4 sm:left-auto sm:right-4 w-full sm:w-96 glass-panel rounded-t-3xl sm:rounded-3xl border-t sm:border border-white/10 shadow-drawer flex flex-col z-50 overflow-hidden animate-slide-in-right select-none max-h-[calc(100dvh-3rem)] sm:max-h-none"
      aria-label={isChat ? 'Chat da Turma' : 'Materiais e Arquivos'}
      onClick={(e) => e.stopPropagation()}
      onTouchEnd={(e) => e.stopPropagation()}
    >
      {/* Puxador visual para mobile (bottom sheet) */}
      <div className="w-10 h-1 bg-white/20 rounded-full mx-auto mt-2.5 sm:hidden shrink-0" />

      {/* Cabeçalho dedicado ao recurso ativo (sem abas duplicadas) */}
      <div className="flex items-center justify-between px-4 py-3.5 border-b border-white/10 shrink-0">
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-9 h-9 rounded-xl bg-vs-primary/15 border border-vs-primary/25 flex items-center justify-center text-vs-primary shrink-0">
            {isChat ? (
              <MessageSquare className="w-4 h-4" />
            ) : (
              <FolderDown className="w-4 h-4" />
            )}
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-white tracking-wide truncate">
              {isChat ? 'Chat da Turma' : 'Materiais e Arquivos'}
            </h3>
            <p className="text-[11px] text-vs-text-secondary truncate">
              {isChat
                ? viewerName
                  ? `Participando como ${viewerName}`
                  : 'Mensagens em tempo real'
                : '0 arquivos disponíveis'}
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

      {/* Estado vazio elegante pronto para receber as funcionalidades da Fase 3 */}
      <div className="flex-1 overflow-y-auto p-6 flex flex-col items-center justify-center text-center">
        <div className="w-16 h-16 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center mb-4">
          {isChat ? (
            <MessageSquare className="w-7 h-7 text-vs-primary/70" />
          ) : (
            <HardDriveDownload className="w-7 h-7 text-vs-primary/70" />
          )}
        </div>

        <h4 className="text-sm font-semibold text-white mb-1.5">
          {isChat ? 'Nenhuma mensagem enviada ainda' : 'Nenhum arquivo compartilhado'}
        </h4>
        <p className="text-xs text-vs-text-secondary leading-relaxed max-w-[260px]">
          {isChat
            ? 'As mensagens e dúvidas da turma durante a transmissão aparecerão aqui em tempo real.'
            : 'Os arquivos e materiais disponibilizados pelo professor ficarão listados aqui para download direto na rede local.'}
        </p>

        <div className="mt-5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-[11px] font-medium text-vs-text-secondary">
          {isChat ? 'Canal de mensagens da sala' : 'Transferência direta na rede local'}
        </div>
      </div>

      {/* Rodapé informativo discreto */}
      <div className="px-4 py-3 border-t border-white/10 text-center text-[11px] text-white/35 shrink-0">
        {isChat
          ? 'Comunicação local sem necessidade de internet'
          : 'Downloads em alta velocidade pela rede local'}
      </div>
    </aside>
  )
}
