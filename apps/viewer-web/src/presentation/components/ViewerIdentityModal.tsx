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
    <div className="relative min-h-[100dvh] w-full flex items-center justify-center p-4 bg-[#131314] overflow-y-auto select-none">
      {/* Card da Portaria */}
      <div className="relative my-auto w-full max-w-md bg-[#1e1f22] p-6 sm:p-8 rounded-3xl border border-white/10 shadow-2xl animate-scale-in">
        {/* Cabeçalho */}
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-[#004a77] text-[#c2e7ff] flex items-center justify-center mb-4">
            <Monitor className="w-8 h-8" />
          </div>

          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#28292c] border border-white/10 text-xs font-medium text-[#9aa0a6] mb-2.5">
            <span
              className={`w-2 h-2 rounded-full ${
                isStreaming ? 'bg-[#46d378]' : 'bg-[#fdd663]'
              }`}
            />
            <span>{isStreaming ? 'Transmissão Ao Vivo' : 'Aguardando Anfitrião'}</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-[#e3e3e3] mb-1">
            ViewSync
          </h1>
          <p className="text-sm text-[#9aa0a6]">
            {isInstitutional
              ? 'Identificação institucional para acessar a sessão'
              : 'Transmissão de tela em tempo real na rede local'}
          </p>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isInstitutional && (
            <div className="flex items-start gap-2.5 p-3 rounded-2xl bg-[#28292c] border border-white/10 text-xs text-[#e3e3e3] animate-fade-in">
              <Info className="w-4 h-4 text-[#a8c7fa] shrink-0 mt-0.5" />
              <span>
                O anfitrião exige matrícula institucional e nome completo para acesso à sessão.
              </span>
            </div>
          )}

          {/* Avatar Preview Dinâmico */}
          <div className="flex justify-center">
            <div className="w-14 h-14 rounded-full bg-[#004a77] flex items-center justify-center text-lg font-bold text-[#c2e7ff] transition-m3">
              {getInitials(viewerName)}
            </div>
          </div>

          {/* Campo Matrícula (Modo Institucional) */}
          {isInstitutional && (
            <div className="animate-fade-in">
              <label
                htmlFor="viewer-enrollment"
                className="flex items-center gap-1.5 text-xs font-medium text-[#9aa0a6] mb-1.5 ml-1"
              >
                <IdCard className="w-3.5 h-3.5 text-[#a8c7fa]" />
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
                className="w-full px-4 py-3 rounded-2xl bg-[#28292c] border border-white/10 text-[#e3e3e3] placeholder-[#9aa0a6]/60 text-sm font-mono uppercase focus:border-[#a8c7fa] focus:bg-[#303134] transition-colors outline-none"
              />
            </div>
          )}

          {/* Campo Nome */}
          <div>
            <label
              htmlFor="viewer-name"
              className="flex items-center gap-1.5 text-xs font-medium text-[#9aa0a6] mb-1.5 ml-1"
            >
              <UserRound className="w-3.5 h-3.5 text-[#a8c7fa]" />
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
              className="w-full px-4 py-3 rounded-2xl bg-[#28292c] border border-white/10 text-[#e3e3e3] placeholder-[#9aa0a6]/60 text-sm focus:border-[#a8c7fa] focus:bg-[#303134] transition-colors outline-none"
            />
          </div>

          {/* Campo Senha da Sala (quando aplicável no modo normal) */}
          {!isInstitutional && roomHasPassword && (
            <div className="animate-fade-in">
              <label
                htmlFor="viewer-password"
                className="flex items-center gap-1.5 text-xs font-medium text-[#9aa0a6] mb-1.5 ml-1"
              >
                <Lock className="w-3.5 h-3.5 text-[#a8c7fa]" />
                <span>Senha da Sala *</span>
              </label>
              <input
                id="viewer-password"
                type="password"
                value={passwordValue}
                onChange={(event) => onPasswordChange(event.target.value)}
                placeholder="Digite a senha da sala"
                className="w-full px-4 py-3 rounded-2xl bg-[#28292c] border border-white/10 text-[#e3e3e3] placeholder-[#9aa0a6]/60 text-sm focus:border-[#a8c7fa] focus:bg-[#303134] transition-colors outline-none"
              />
            </div>
          )}

          {/* Mensagem de erro de validação/autenticação */}
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-[#3c1e1e] text-xs font-medium text-[#f2b8b5] animate-fade-in"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-[#f2b8b5] shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Botão Entrar na Sessão */}
          <button
            type="submit"
            className="w-full mt-2 py-3.5 px-6 rounded-full bg-[#a8c7fa] text-[#062e6f] font-semibold text-sm flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer"
          >
            <span>Entrar na Sessão</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Rodapé do card */}
        <div className="mt-6 pt-4 border-t border-white/10 flex items-center justify-between gap-2 text-xs text-[#9aa0a6]">
          <div className="flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5 text-[#a8c7fa] shrink-0" />
            <span>Rede Local 100% Offline</span>
          </div>
          <div className="flex items-center gap-1.5 truncate">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isConnected ? 'bg-[#46d378]' : 'bg-[#ea4335]'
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
