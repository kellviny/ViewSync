import { useId } from 'react'
import { Globe, Lock, Play, Users, Zap } from 'lucide-react'
import type { RoomMode } from '../../domain/models/StreamConfig'

const FPS_OPTIONS = [
  { value: 15, label: 'Econômica', hint: '15 FPS' },
  { value: 30, label: 'Equilibrada', hint: '30 FPS' },
  { value: 60, label: 'Mais Fluida', hint: '60 FPS' },
]

const ROOM_MODE_OPTIONS: { value: RoomMode; label: string; hint: string }[] = [
  { value: 'normal', label: 'Padrão', hint: 'Só nome' },
  { value: 'institutional', label: 'Institucional', hint: 'Matrícula + nome' },
]

interface StreamSettingsBarProps {
  fps: number
  roomMode: RoomMode
  password: string
  isStreaming: boolean
  isStarting: boolean
  canStart: boolean
  networkInterfaces: { name: string; ip: string }[]
  serverIp: string
  onChangeFps: (fps: number) => void
  onChangeRoomMode: (mode: RoomMode) => void
  onChangePassword: (password: string) => void
  onSetNetwork: (ip: string, network: string) => void
  onStartStream: () => void
}

export const StreamSettingsBar = ({
  fps,
  roomMode,
  password,
  isStreaming,
  isStarting,
  canStart,
  networkInterfaces,
  serverIp,
  onChangeFps,
  onChangeRoomMode,
  onChangePassword,
  onSetNetwork,
  onStartStream,
}: StreamSettingsBarProps) => {
  const passwordInputId = useId()

  // Oculta completamente durante o streaming (controles ficam no header e no painel)
  if (isStreaming) return null

  return (
    <section
      aria-label="Configurações da transmissão"
      className="glass-panel rounded-3xl p-4 flex flex-wrap lg:flex-nowrap items-end gap-3 xl:gap-4"
    >
      {/* Fluidez da Transmissão */}
      <div className="flex flex-col gap-1.5 shrink-0">
        <span
          className="text-[11px] font-medium flex items-center gap-1.5 px-0.5"
          style={{ color: 'var(--vs-text-secondary)' }}
        >
          <Zap className="w-3.5 h-3.5" style={{ color: 'var(--vs-primary)' }} />
          Fluidez da Transmissão
        </span>
        <div
          className="inline-flex items-center gap-0.5 p-1 rounded-2xl"
          style={{
            background: 'var(--vs-surface-container)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          {FPS_OPTIONS.map((opt) => {
            const active = fps === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                disabled={isStreaming}
                onClick={() => onChangeFps(opt.value)}
                className="px-2.5 py-1.5 rounded-xl text-left transition-m3 cursor-pointer disabled:opacity-50"
                style={{
                  background: active ? 'var(--vs-primary)' : 'transparent',
                  color: active ? 'var(--vs-on-primary)' : 'var(--vs-text-secondary)',
                }}
              >
                <span className="block text-[11px] font-semibold leading-tight whitespace-nowrap">
                  {opt.label}
                </span>
                <span className="block text-[10px] leading-tight opacity-80 whitespace-nowrap">
                  {opt.hint}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Modo da Sala */}
      <div className="flex flex-col gap-1.5 shrink-0">
        <span
          className="text-[11px] font-medium flex items-center gap-1.5 px-0.5"
          style={{ color: 'var(--vs-text-secondary)' }}
        >
          <Users className="w-3.5 h-3.5" style={{ color: 'var(--vs-primary)' }} />
          Modo da Sala
        </span>
        <div
          className="inline-flex items-center gap-0.5 p-1 rounded-2xl"
          style={{
            background: 'var(--vs-surface-container)',
            border: '1px solid rgba(255, 255, 255, 0.08)',
          }}
        >
          {ROOM_MODE_OPTIONS.map((opt) => {
            const active = roomMode === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                disabled={isStreaming}
                onClick={() => onChangeRoomMode(opt.value)}
                className="px-2.5 py-1.5 rounded-xl text-left transition-m3 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                style={{
                  background: active ? 'var(--vs-primary)' : 'transparent',
                  color: active ? 'var(--vs-on-primary)' : 'var(--vs-text-secondary)',
                }}
              >
                <span className="block text-[11px] font-semibold leading-tight whitespace-nowrap">
                  {opt.label}
                </span>
                <span className="block text-[10px] leading-tight opacity-80 whitespace-nowrap">
                  {opt.hint}
                </span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Rede Local */}
      <div className="flex flex-col gap-1.5 flex-1 min-w-[140px]">
        <label
          htmlFor={`${passwordInputId}-network`}
          className="text-[11px] font-medium flex items-center gap-1.5 px-0.5"
          style={{ color: 'var(--vs-text-secondary)' }}
        >
          <Globe className="w-3.5 h-3.5" style={{ color: 'var(--vs-primary)' }} />
          Rede Local
        </label>
        <div className="relative flex items-center">
          <Globe
            className="absolute left-3 w-3.5 h-3.5 pointer-events-none"
            style={{ color: 'var(--vs-text-secondary)' }}
          />
          <select
            id={`${passwordInputId}-network`}
            className="vs-select h-[44px] text-xs font-medium"
            style={{ paddingLeft: '2.125rem' }}
            value={serverIp}
            onChange={(e) => {
              const selected = networkInterfaces.find((n) => n.ip === e.target.value)
              if (selected) onSetNetwork(selected.ip, selected.name)
            }}
            disabled={isStreaming || networkInterfaces.length === 0}
          >
            {networkInterfaces.length === 0 && <option value={serverIp}>Carregando...</option>}
            {networkInterfaces.map((n) => (
              <option key={n.ip} value={n.ip}>
                {n.name} ({n.ip})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Senha da Sala (oculta no modo Institucional) */}
      {roomMode !== 'institutional' && (
        <div className="flex flex-col gap-1.5 flex-1 min-w-[125px] max-w-[180px]">
          <label
            htmlFor={passwordInputId}
            className="text-[11px] font-medium flex items-center gap-1.5 px-0.5"
            style={{ color: 'var(--vs-text-secondary)' }}
          >
            <Lock className="w-3.5 h-3.5" style={{ color: 'var(--vs-primary)' }} />
            Senha da Sala
          </label>
          <div className="relative flex items-center">
            <Lock
              className="absolute left-3 w-3.5 h-3.5 pointer-events-none"
              style={{ color: 'var(--vs-text-secondary)' }}
            />
            <input
              id={passwordInputId}
              type="password"
              name={`room-pass-${passwordInputId}`}
              readOnly
              onFocus={(e) => e.target.removeAttribute('readonly')}
              autoComplete="new-password"
              placeholder="Opcional..."
              className="vs-input h-[44px] text-xs"
              style={{ paddingLeft: '2.125rem' }}
              value={password}
              onChange={(e) => onChangePassword(e.target.value)}
              disabled={isStreaming}
            />
          </div>
        </div>
      )}

      {/* CTA Primário M3 */}
      <button
        type="button"
        onClick={onStartStream}
        disabled={!canStart || isStarting}
        className="ml-auto shrink-0 h-[44px] px-5 rounded-full font-semibold text-xs whitespace-nowrap flex items-center justify-center gap-2 transition-m3 cursor-pointer hover:brightness-110 active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed"
        style={{
          background: 'var(--vs-primary)',
          color: 'var(--vs-on-primary)',
        }}
      >
        {isStarting ? (
          <>
            <span
              className="w-4 h-4 rounded-full border-2 animate-spin"
              style={{
                borderColor: 'rgba(6, 46, 111, 0.25)',
                borderTopColor: 'var(--vs-on-primary)',
              }}
            />
            <span>Iniciando...</span>
          </>
        ) : (
          <>
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>Iniciar Transmissão</span>
          </>
        )}
      </button>
    </section>
  )
}
