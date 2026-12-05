import { ArrowRight, IdCard, Info, Lock, Monitor, Sparkles, UserRound } from 'lucide-react'
import type { RoomMode } from '../../domain/models/RoomState'

interface ViewerIdentityModalProps {
  roomMode: RoomMode
  viewerEnrollment: string
  viewerName: string
  error: string
  passwordValue: string
  roomHasPassword: boolean
  isStreaming?: boolean
  isConnected?: boolean
  networkName?: string
  onEnrollmentChange: (value: string) => void
  onNameChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onContinue: () => void
}

const getInitials = (name: string): string => {
  const trimmed = name.trim()
  if (!trimmed) return 'VS'
  const parts = trimmed.split(/\s+/)
  if (parts.length === 1) return parts[0].substring(0, 2).toUpperCase()
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase()
}

export const ViewerIdentityModal = ({
  roomMode,
  viewerEnrollment,
  viewerName,
  error,
  passwordValue,
  roomHasPassword,
  isStreaming = false,
  isConnected = true,
  networkName,
  onEnrollmentChange,
  onNameChange,
  onPasswordChange,
  onContinue,
}: ViewerIdentityModalProps) => {
  const isInstitutional = roomMode === 'institutional'

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    onContinue()
  }

  return (
    <div className="relative min-h-[100dvh] w-full flex items-center justify-center p-4 bg-vs-surface-dim overflow-y-auto select-none">
      {/* Luzes de fundo sutis inspiradas no Material 3 Expressive */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -left-40 w-96 h-96 bg-vs-primary/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-vs-primary-container/20 rounded-full blur-3xl" />
      </div>

      {/* Card da Portaria */}
      <div className="relative my-auto w-full max-w-md glass-panel p-6 sm:p-8 rounded-3xl border border-white/10 shadow-2xl animate-scale-in">
        {/* Cabeçalho */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-vs-primary/20 to-vs-primary-container/30 border border-vs-primary/30 flex items-center justify-center mb-4 shadow-lg">
            <Monitor className="w-8 h-8 text-vs-primary" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/5 border border-white/10 text-xs font-medium text-vs-text-secondary mb-2.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isStreaming ? 'bg-vs-live animate-pulse' : 'bg-vs-hand'
              }`}
            />
            <span>{isStreaming ? 'Transmissão Ao Vivo' : 'Aguardando Professor'}</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-white mb-1">
            ViewSync
          </h1>
          <p className="text-sm text-vs-text-secondary">
            {isInstitutional
              ? 'Identificação institucional para acessar a aula'
              : 'Transmissão de tela em tempo real na rede local'}
          </p>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isInstitutional && (
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-vs-primary/10 border border-vs-primary/20 text-xs text-vs-text-secondary animate-fade-in">
              <Info className="w-4 h-4 text-vs-primary shrink-0 mt-0.5" />
              <span>
                O professor exige matrícula institucional e nome completo para acesso à aula.
              </span>
            </div>
          )}

          {/* Avatar Preview Dinâmico */}
          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-full bg-vs-surface-container-high border-2 border-vs-primary/40 flex items-center justify-center text-lg font-bold text-vs-primary shadow-inner transition-m3">
              {getInitials(viewerName)}
            </div>
          </div>

          {/* Campo Matrícula (Modo Institucional) */}
          {isInstitutional && (
            <div className="animate-fade-in">
              <label
                htmlFor="viewer-enrollment"
                className="flex items-center gap-1.5 text-xs font-medium text-vs-text-secondary mb-1.5 ml-1"
              >
                <IdCard className="w-3.5 h-3.5 text-vs-primary" />
                <span>Matrícula *</span>
              </label>
              <input
                id="viewer-enrollment"
                type="text"
                value={viewerEnrollment}
                onChange={(event) => onEnrollmentChange(event.target.value)}
                placeholder="Ex: 2024123ABCD1234"
                maxLength={15}
                autoFocus
                className="w-full px-4 py-3 rounded-2xl bg-vs-surface-container border border-white/10 text-vs-text-primary placeholder-white/30 text-sm font-mono uppercase focus:border-vs-primary focus:bg-vs-surface-container-high transition-colors outline-none"
              />
            </div>
          )}

          {/* Campo Nome */}
          <div>
            <label
              htmlFor="viewer-name"
              className="flex items-center gap-1.5 text-xs font-medium text-vs-text-secondary mb-1.5 ml-1"
            >
              <UserRound className="w-3.5 h-3.5 text-vs-primary" />
              <span>{isInstitutional ? 'Nome Completo *' : 'Seu Nome ou Apelido *'}</span>
            </label>
            <input
              id="viewer-name"
              type="text"
              value={viewerName}
              onChange={(event) => onNameChange(event.target.value)}
              placeholder={isInstitutional ? 'Ex: Maria Silva' : 'Ex: João Silva'}
              maxLength={80}
              autoFocus={!isInstitutional}
              className="w-full px-4 py-3 rounded-2xl bg-vs-surface-container border border-white/10 text-vs-text-primary placeholder-white/30 text-sm focus:border-vs-primary focus:bg-vs-surface-container-high transition-colors outline-none"
            />
          </div>

          {/* Campo Senha da Sala (quando aplicável no modo normal) */}
          {!isInstitutional && roomHasPassword && (
            <div className="animate-fade-in">
              <label
                htmlFor="viewer-password"
                className="flex items-center gap-1.5 text-xs font-medium text-vs-text-secondary mb-1.5 ml-1"
              >
                <Lock className="w-3.5 h-3.5 text-vs-primary" />
                <span>Senha da Sala *</span>
              </label>
              <input
                id="viewer-password"
                type="password"
                value={passwordValue}
                onChange={(event) => onPasswordChange(event.target.value)}
                placeholder="Digite a senha da sala"
                className="w-full px-4 py-3 rounded-2xl bg-vs-surface-container border border-white/10 text-vs-text-primary placeholder-white/30 text-sm focus:border-vs-primary focus:bg-vs-surface-container-high transition-colors outline-none"
              />
            </div>
          )}

          {/* Mensagem de erro de validação/autenticação */}
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-vs-danger/10 border border-vs-danger/25 text-xs font-medium text-vs-danger animate-fade-in"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-vs-danger shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Botão Entrar na Aula */}
          <button
            type="submit"
            className="w-full mt-2 py-3.5 px-6 rounded-full bg-vs-primary text-vs-on-primary font-semibold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all shadow-lg shadow-vs-primary/20 cursor-pointer"
          >
            <span>Entrar na Aula</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Rodapé do card */}
        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-2 text-xs text-vs-text-secondary">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-vs-primary shrink-0" />
            <span>Rede Local 100% Offline</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isConnected ? 'bg-vs-live' : 'bg-vs-danger animate-pulse'
              }`}
            />
            <span className="truncate">
              {networkName || (isConnected ? 'Conectado' : 'Reconectando...')}
            </span>
          </div>
        </div>
      </div>
    </div>
  )
}
