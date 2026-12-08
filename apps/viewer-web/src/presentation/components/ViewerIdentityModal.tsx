import { ArrowRight, Info, Monitor } from 'lucide-react'
import type { RoomMode } from '../../domain/models/RoomState'
import { ThemeSwitcher } from './ThemeSwitcher'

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

interface OutlinedFieldProps {
  id: string
  label: string
  type?: string
  value: string
  onChange: (value: string) => void
  maxLength?: number
  autoFocus?: boolean
  hint?: string
  inputClassName?: string
}

const OutlinedField = ({
  id,
  label,
  type = 'text',
  value,
  onChange,
  maxLength,
  autoFocus = false,
  hint,
  inputClassName = '',
}: OutlinedFieldProps) => {
  const hasValue = value.length > 0

  return (
    <div className="space-y-1">
      <div className="relative">
        <input
          id={id}
          type={type}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder=" "
          maxLength={maxLength}
          autoFocus={autoFocus}
          className={`peer w-full h-14 px-4 rounded-xl bg-transparent border border-m3-outline text-[16px] text-m3-on-surface focus:border-2 focus:border-m3-primary focus:px-[15px] transition-colors outline-none ${inputClassName}`}
        />
        <label
          htmlFor={id}
          className={`pointer-events-none absolute left-3 px-1.5 bg-m3-surface transition-all duration-150 ${
            hasValue
              ? 'top-0 -translate-y-1/2 text-xs font-medium text-m3-on-surface-variant peer-focus:text-m3-primary'
              : 'top-1/2 -translate-y-1/2 text-[16px] text-m3-on-surface-variant peer-focus:top-0 peer-focus:text-xs peer-focus:font-medium peer-focus:text-m3-primary'
          }`}
        >
          {label}
        </label>
      </div>
      {hint && (
        <p className="text-[11px] text-m3-on-surface-variant px-3">{hint}</p>
      )}
    </div>
  )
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
    <div className="relative min-h-[100dvh] w-full flex items-center justify-center p-4 bg-m3-bg text-m3-on-surface overflow-y-auto select-none">
      {/* Card da Portaria M3 Expressive */}
      <div className="relative my-auto w-full max-w-md bg-m3-surface p-6 sm:p-8 rounded-[28px] border border-m3-outline-variant/40 shadow-[0_8px_32px_rgba(0,0,0,0.16)] animate-scale-in">
        {/* Seletor de Aparência no topo direito */}
        <div className="absolute top-5 right-5 z-10">
          <ThemeSwitcher menuPlacement="bottom" align="right" compact />
        </div>

        {/* Cabeçalho */}
        <div className="flex flex-col items-center text-center mb-6 pt-2">
          <div className="w-16 h-16 rounded-2xl bg-m3-secondary-container text-m3-on-secondary-container flex items-center justify-center mb-4">
            <Monitor className="w-8 h-8" />
          </div>

          <div
            className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium mb-3 ${
              isStreaming
                ? 'bg-m3-tertiary-container text-m3-on-tertiary-container'
                : 'bg-m3-container text-m3-on-surface-variant'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                isStreaming ? 'bg-m3-tertiary' : 'bg-m3-outline'
              }`}
            />
            <span>{isStreaming ? 'Transmissão Ao Vivo' : 'Aguardando Anfitrião'}</span>
          </div>

          <h1 className="text-2xl font-bold tracking-tight text-m3-on-surface mb-1">
            ViewSync
          </h1>
          <p className="text-sm text-m3-on-surface-variant">
            {isInstitutional
              ? 'Identificação do participante para acessar a sessão'
              : 'Transmissão de tela em tempo real na rede local'}
          </p>
        </div>

        {/* Formulário */}
        <form onSubmit={handleSubmit} className="space-y-4">
          {isInstitutional && (
            <div className="flex items-start gap-2.5 p-3.5 rounded-2xl bg-m3-container border border-m3-outline-variant/40 text-xs text-m3-on-surface animate-fade-in">
              <Info className="w-4 h-4 text-m3-primary shrink-0 mt-0.5" />
              <span>
                O anfitrião exige matrícula institucional e nome completo do participante para acesso à sessão.
              </span>
            </div>
          )}

          {/* Campo Matrícula (Modo Institucional) */}
          {isInstitutional && (
            <div className="animate-fade-in">
              <OutlinedField
                id="viewer-enrollment"
                label="Matrícula *"
                value={viewerEnrollment}
                onChange={onEnrollmentChange}
                maxLength={15}
                autoFocus
                hint="Padrão institucional: Ex. 2024123ABCD1234"
                inputClassName="font-mono uppercase"
              />
            </div>
          )}

          {/* Campo Nome */}
          <OutlinedField
            id="viewer-name"
            label={isInstitutional ? 'Nome Completo do Participante *' : 'Nome do Participante *'}
            value={viewerName}
            onChange={onNameChange}
            maxLength={80}
            autoFocus={!isInstitutional}
          />

          {/* Campo Senha da Sala (quando aplicável no modo normal) */}
          {!isInstitutional && roomHasPassword && (
            <div className="animate-fade-in">
              <OutlinedField
                id="viewer-password"
                label="Senha da Sessão *"
                type="password"
                value={passwordValue}
                onChange={onPasswordChange}
              />
            </div>
          )}

          {/* Mensagem de erro de validação/autenticação */}
          {error && (
            <div
              role="alert"
              className="flex items-center gap-2 px-3.5 py-2.5 rounded-2xl bg-m3-error-container text-xs font-medium text-m3-on-error-container animate-fade-in"
            >
              <span className="w-1.5 h-1.5 rounded-full bg-m3-error shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Botão Entrar na Sessão */}
          <button
            type="submit"
            className="w-full mt-2 h-12 px-6 rounded-full bg-m3-primary text-m3-on-primary m3-state-layer font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-transform cursor-pointer"
          >
            <span>Entrar na Sessão</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        {/* Rodapé do card */}
        <div className="mt-6 pt-4 border-t border-m3-outline-variant/40 flex items-center justify-between gap-2 text-xs text-m3-on-surface-variant">
          <span>Rede Local 100% Offline</span>
          <div className="flex items-center gap-1.5 truncate">
            <span
              className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                isConnected ? 'bg-m3-tertiary' : 'bg-m3-danger'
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
