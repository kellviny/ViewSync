import { useEffect, useId, useState } from 'react'
import {
  Check,
  Eye,
  EyeOff,
  FolderUp,
  Globe,
  Lock,
  MonitorOff,
  Settings,
  Users,
  X,
  Zap,
} from 'lucide-react'
import type { RoomMode } from '../../domain/models/StreamConfig'

const ROOM_MODE_OPTIONS: { value: RoomMode; label: string; hint: string }[] = [
  {
    value: 'normal',
    label: 'Padrão',
    hint: 'Entrada rápida com nome e senha opcional',
  },
  {
    value: 'institutional',
    label: 'Institucional',
    hint: 'Exige matrícula válida e nome completo',
  },
]

const FPS_OPTIONS = [
  { value: 15, label: 'Econômica 15 FPS', hint: 'Slides e redes mais lentas' },
  { value: 30, label: 'Equilibrada 30 FPS', hint: 'Padrão recomendado para sessões' },
  { value: 60, label: 'Mais Fluida 60 FPS', hint: 'Vídeos e movimentos rápidos' },
]

const UPLOAD_LIMIT_OPTIONS = [5, 10, 25, 50]

interface SettingsModalProps {
  isOpen: boolean
  onClose: () => void
  isStreaming: boolean
  roomMode: RoomMode
  fps: number
  password: string
  serverIp: string
  networkInterfaces: { name: string; ip: string }[]
  hideWindowOnFullscreen: boolean
  maxUploadSizeMb: number
  onChangeRoomMode: (mode: RoomMode) => void
  onChangeFps: (fps: number) => void
  onChangePassword: (password: string) => void
  onSetNetwork: (ip: string, network: string) => void
  onChangeHideWindowOnFullscreen: (enabled: boolean) => void
  onChangeMaxUploadSizeMb: (mb: number) => void
}

export const SettingsModal = ({
  isOpen,
  onClose,
  isStreaming,
  roomMode,
  fps,
  password,
  serverIp,
  networkInterfaces,
  hideWindowOnFullscreen,
  maxUploadSizeMb,
  onChangeRoomMode,
  onChangeFps,
  onChangePassword,
  onSetNetwork,
  onChangeHideWindowOnFullscreen,
  onChangeMaxUploadSizeMb,
}: SettingsModalProps) => {
  const fieldId = useId()
  const [draftRoomMode, setDraftRoomMode] = useState<RoomMode>(roomMode)
  const [draftFps, setDraftFps] = useState<number>(fps)
  const [draftPassword, setDraftPassword] = useState<string>(password)
  const [draftIp, setDraftIp] = useState<string>(serverIp)
  const [draftHideOnFullscreen, setDraftHideOnFullscreen] = useState<boolean>(
    hideWindowOnFullscreen
  )
  const [draftMaxUploadSizeMb, setDraftMaxUploadSizeMb] = useState<number>(maxUploadSizeMb)
  const [showPassword, setShowPassword] = useState<boolean>(false)

  useEffect(() => {
    if (!isOpen) return
    setDraftRoomMode(roomMode)
    setDraftFps(fps)
    setDraftPassword(password)
    setDraftIp(serverIp)
    setDraftHideOnFullscreen(hideWindowOnFullscreen)
    setDraftMaxUploadSizeMb(maxUploadSizeMb)
    setShowPassword(false)
  }, [
    isOpen,
    roomMode,
    fps,
    password,
    serverIp,
    hideWindowOnFullscreen,
    maxUploadSizeMb,
  ])

  useEffect(() => {
    if (!isOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isOpen, onClose])

  if (!isOpen) return null

  const handleSave = () => {
    if (!isStreaming) {
      if (draftRoomMode !== roomMode) onChangeRoomMode(draftRoomMode)
      if (draftFps !== fps) onChangeFps(draftFps)
      if (draftPassword !== password) onChangePassword(draftPassword)
      if (draftIp !== serverIp) {
        const selected = networkInterfaces.find((n) => n.ip === draftIp)
        if (selected) onSetNetwork(selected.ip, selected.name)
      }
    }

    if (draftHideOnFullscreen !== hideWindowOnFullscreen) {
      onChangeHideWindowOnFullscreen(draftHideOnFullscreen)
    }

    if (draftMaxUploadSizeMb !== maxUploadSizeMb) {
      onChangeMaxUploadSizeMb(draftMaxUploadSizeMb)
    }

    onClose()
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Configurações da Sala e Transmissão"
      className="fixed inset-0 z-[90] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in select-none"
    >
      <div className="bg-m3-surface border border-m3-outline-variant/50 rounded-3xl max-w-xl w-full flex flex-col shadow-2xl max-h-[90vh] overflow-hidden animate-scale-in">
        {/* Cabeçalho */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-m3-outline-variant/45 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-2xl bg-m3-secondary-container text-m3-on-secondary-container flex items-center justify-center shrink-0">
              <Settings className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base font-bold text-m3-on-surface truncate">
                Configurações da Sala e Transmissão
              </h2>
              <p className="text-[11px] text-m3-on-surface-variant truncate">
                Personalize o acesso da sala, fluidez do vídeo, rede e entregas
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar configurações"
            className="p-2 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant hover:text-m3-on-surface transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Conteúdo rolável */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
          {isStreaming && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-m3-warning-container text-xs text-m3-on-warning-container font-medium">
              Modo da sala, fluidez, senha e interface de rede ficam bloqueados enquanto a transmissão estiver ao vivo.
            </div>
          )}

          {/* Modo da Sala */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-m3-on-surface uppercase tracking-wider flex items-center gap-2">
              <Users className="w-3.5 h-3.5 text-m3-primary" />
              <span>Modo da Sala</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {ROOM_MODE_OPTIONS.map((opt) => {
                const active = draftRoomMode === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => setDraftRoomMode(opt.value)}
                    className={`p-3 rounded-2xl border text-left m3-shape-morph cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-m3-secondary-container border-m3-primary text-m3-on-secondary-container'
                        : 'bg-m3-container border-m3-outline-variant/45 text-m3-on-surface-variant hover:bg-m3-container-high hover:text-m3-on-surface'
                    }`}
                  >
                    <div
                      className={`text-xs font-semibold ${
                        active ? 'text-m3-on-secondary-container' : 'text-m3-on-surface'
                      }`}
                    >
                      {opt.label}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 leading-snug ${
                        active ? 'text-m3-on-secondary-container/85' : 'text-m3-on-surface-variant'
                      }`}
                    >
                      {opt.hint}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Senha da Sala (apenas modo Padrão) */}
          {draftRoomMode === 'normal' && (
            <div className="space-y-2">
              <label
                htmlFor={`${fieldId}-password`}
                className="text-xs font-bold text-m3-on-surface uppercase tracking-wider flex items-center gap-2"
              >
                <Lock className="w-3.5 h-3.5 text-m3-primary" />
                <span>Senha da Sala</span>
              </label>

              <div className="relative flex items-center">
                <Lock className="w-3.5 h-3.5 text-m3-on-surface-variant absolute left-3.5 pointer-events-none" />
                <input
                  id={`${fieldId}-password`}
                  type={showPassword ? 'text' : 'password'}
                  name={`room-pass-${fieldId}`}
                  readOnly
                  onFocus={(e) => e.target.removeAttribute('readonly')}
                  autoComplete="new-password"
                  placeholder="Opcional (deixe em branco para acesso livre)"
                  value={draftPassword}
                  onChange={(e) => setDraftPassword(e.target.value)}
                  disabled={isStreaming}
                  className="vs-input pl-9 pr-10 text-xs"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-2.5 p-1 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant hover:text-m3-on-surface cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          )}

          {/* Fluidez da Transmissão */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-m3-on-surface uppercase tracking-wider flex items-center gap-2">
              <Zap className="w-3.5 h-3.5 text-m3-primary" />
              <span>Fluidez da Transmissão</span>
            </label>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {FPS_OPTIONS.map((opt) => {
                const active = draftFps === opt.value
                return (
                  <button
                    key={opt.value}
                    type="button"
                    disabled={isStreaming}
                    onClick={() => setDraftFps(opt.value)}
                    className={`p-3 rounded-2xl border text-left m3-shape-morph cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                      active
                        ? 'bg-m3-secondary-container border-m3-primary text-m3-on-secondary-container'
                        : 'bg-m3-container border-m3-outline-variant/45 text-m3-on-surface-variant hover:bg-m3-container-high hover:text-m3-on-surface'
                    }`}
                  >
                    <div
                      className={`text-xs font-semibold ${
                        active ? 'text-m3-on-secondary-container' : 'text-m3-on-surface'
                      }`}
                    >
                      {opt.label}
                    </div>
                    <div
                      className={`text-[11px] mt-0.5 leading-snug ${
                        active ? 'text-m3-on-secondary-container/85' : 'text-m3-on-surface-variant'
                      }`}
                    >
                      {opt.hint}
                    </div>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Interface de Rede */}
          <div className="space-y-2">
            <label
              htmlFor={`${fieldId}-network`}
              className="text-xs font-bold text-m3-on-surface uppercase tracking-wider flex items-center gap-2"
            >
              <Globe className="w-3.5 h-3.5 text-m3-primary" />
              <span>Interface de Rede</span>
            </label>

            <div className="relative flex items-center">
              <Globe className="w-3.5 h-3.5 text-m3-on-surface-variant absolute left-3.5 pointer-events-none" />
              <select
                id={`${fieldId}-network`}
                value={draftIp}
                onChange={(e) => setDraftIp(e.target.value)}
                disabled={isStreaming || networkInterfaces.length === 0}
                className="vs-select text-xs font-medium"
                style={{ paddingLeft: '2.25rem' }}
              >
                {networkInterfaces.length === 0 && (
                  <option value={draftIp}>Carregando interfaces...</option>
                )}
                {networkInterfaces.map((n) => (
                  <option key={n.ip} value={n.ip}>
                    {n.name} ({n.ip})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Ocultar janela ao espelhar tela inteira */}
          <div className="rounded-2xl p-3.5 bg-m3-container border border-m3-outline-variant/45 flex items-center justify-between gap-3">
            <div className="flex items-start gap-2.5 min-w-0">
              <MonitorOff className="w-4 h-4 text-m3-primary shrink-0 mt-0.5" />
              <div className="min-w-0">
                <span className="block text-xs font-semibold text-m3-on-surface">
                  Ocultar janela ao espelhar tela inteira
                </span>
                <span className="block text-[11px] text-m3-on-surface-variant mt-0.5 leading-relaxed">
                  Esconde da captura e minimiza o Estúdio automaticamente ao iniciar ou trocar para tela inteira.
                </span>
              </div>
            </div>

            <button
              type="button"
              role="switch"
              aria-checked={draftHideOnFullscreen}
              aria-label="Ocultar janela ao espelhar tela inteira"
              onClick={() => setDraftHideOnFullscreen((prev) => !prev)}
              className="w-11 h-6 rounded-full p-0.5 transition-m3 cursor-pointer shrink-0 flex items-center"
              style={{
                background: draftHideOnFullscreen
                  ? 'var(--m3-tertiary)'
                  : 'var(--m3-surface-container-highest)',
                justifyContent: draftHideOnFullscreen ? 'flex-end' : 'flex-start',
              }}
            >
              <span
                className="w-5 h-5 rounded-full shadow-sm transition-m3"
                style={{
                  background: draftHideOnFullscreen ? 'var(--m3-surface)' : 'var(--m3-outline)',
                }}
              />
            </button>
          </div>

          {/* Limite de entrega dos participantes */}
          <div className="space-y-2">
            <label className="text-xs font-bold text-m3-on-surface uppercase tracking-wider flex items-center gap-2">
              <FolderUp className="w-3.5 h-3.5 text-m3-primary" />
              <span>Limite de entrega dos participantes</span>
            </label>

            <div className="grid grid-cols-4 gap-2">
              {UPLOAD_LIMIT_OPTIONS.map((mb) => {
                const active = draftMaxUploadSizeMb === mb
                return (
                  <button
                    key={mb}
                    type="button"
                    onClick={() => setDraftMaxUploadSizeMb(mb)}
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold font-mono m3-shape-morph cursor-pointer ${
                      active
                        ? 'bg-m3-secondary-container border-m3-primary text-m3-on-secondary-container'
                        : 'bg-m3-container border-m3-outline-variant/45 text-m3-on-surface-variant hover:bg-m3-container-high hover:text-m3-on-surface'
                    }`}
                  >
                    {mb} MB
                  </button>
                )
              })}
            </div>
            <p className="text-[11px] text-m3-on-surface-variant">
              Tamanho máximo permitido por arquivo enviado pelos participantes na aba Arquivos.
            </p>
          </div>
        </div>

        {/* Rodapé */}
        <div className="px-6 py-4 border-t border-m3-outline-variant/45 flex items-center justify-end gap-2 shrink-0 bg-m3-surface">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-full bg-m3-container-high hover:bg-m3-container-highest border border-m3-outline-variant/50 text-m3-on-surface text-xs font-medium m3-state-layer m3-shape-morph cursor-pointer"
          >
            Cancelar
          </button>

          <button
            type="button"
            onClick={handleSave}
            className="px-5 py-2 rounded-full bg-m3-primary text-m3-on-primary text-xs font-semibold flex items-center gap-1.5 m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Salvar</span>
          </button>
        </div>
      </div>
    </div>
  )
}
