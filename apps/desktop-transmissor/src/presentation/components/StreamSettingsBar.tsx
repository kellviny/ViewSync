import { Check, Eye, EyeOff, GraduationCap, KeyRound, Loader2, MonitorUp, Network } from 'lucide-react'
import { useState } from 'react'
import type { AppMode } from '../../domain/models/StreamConfig'

const FPS_OPTIONS = [
  { value: 30, label: '30 FPS' },
  { value: 60, label: '60 FPS' },
] as const

const MODE_OPTIONS: { value: AppMode; label: string }[] = [
  { value: 'normal', label: 'Padrão' },
  { value: 'institutional', label: 'Institucional' },
]

export type StreamSettingsBarProps = {
  appMode: AppMode
  fps: number
  password: string
  isStreaming: boolean
  isStarting: boolean
  canStart: boolean
  networkInterfaces: { name: string; ip: string }[]
  serverIp: string
  onChangeAppMode: (mode: AppMode) => void
  onChangeFps: (fps: number) => void
  onChangePassword: (password: string) => void
  onSetNetwork: (ip: string, network: string) => void
  onStartStream: () => void
}

export const StreamSettingsBar = ({
  appMode,
  fps,
  password,
  isStreaming,
  isStarting,
  canStart,
  networkInterfaces,
  serverIp,
  onChangeAppMode,
  onChangeFps,
  onChangePassword,
  onSetNetwork,
  onStartStream,
}: StreamSettingsBarProps) => {
  const [showPin, setShowPin] = useState(false)

  if (isStreaming) return null

  return (
    <div
      role="toolbar"
      aria-label="Configurações da apresentação"
      className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/50 p-4 flex flex-wrap items-end gap-4"
    >
      {/* M3 Segmented Button: Modo da Sala */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1.5 px-1">
          <GraduationCap aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          Modo da sala
        </span>
        <div
          role="group"
          aria-label="Modo da sala"
          className="inline-flex h-10 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] overflow-hidden divide-x divide-[var(--m3-outline-variant)]"
        >
          {MODE_OPTIONS.map((opt) => {
            const active = appMode === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeAppMode(opt.value)}
                className={`m3-interactive inline-flex items-center justify-center gap-1.5 px-4 text-xs font-medium cursor-pointer ${
                  active
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold'
                    : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] hover:text-[var(--m3-on-surface)]'
                }`}
              >
                {active && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                <span>{opt.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* M3 Segmented Pills: Taxa de Quadros */}
      <div className="flex flex-col gap-1.5">
        <span className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] px-1">
          Taxa de quadros
        </span>
        <div
          role="group"
          aria-label="Taxa de quadros"
          className="inline-flex h-10 rounded-full border border-[var(--m3-outline-variant)] bg-[var(--m3-surface-container-low)] overflow-hidden divide-x divide-[var(--m3-outline-variant)]"
        >
          {FPS_OPTIONS.map((opt) => {
            const active = fps === opt.value
            return (
              <button
                key={opt.value}
                type="button"
                aria-pressed={active}
                onClick={() => onChangeFps(opt.value)}
                className={`m3-interactive inline-flex items-center justify-center gap-1.5 px-3.5 text-xs font-medium cursor-pointer ${
                  active
                    ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold'
                    : 'text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-high)] hover:text-[var(--m3-on-surface)]'
                }`}
              >
                {active && <Check aria-hidden="true" className="w-3.5 h-3.5 shrink-0" />}
                <span>{opt.label}</span>
              </button>
            )
          })}
        </div>
      </div>

      {/* Interface de Rede */}
      <div className="flex flex-col gap-1.5 flex-1 min-w-[175px]">
        <label
          htmlFor="studio-network-select"
          className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1.5 px-1"
        >
          <Network aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          Interface de rede
        </label>
        <select
          id="studio-network-select"
          className="m3-select rounded-full"
          value={serverIp}
          onChange={(e) => {
            const selected = networkInterfaces.find((n) => n.ip === e.target.value)
            if (selected) onSetNetwork(selected.ip, selected.name)
          }}
          disabled={networkInterfaces.length === 0}
        >
          {networkInterfaces.length === 0 && <option value={serverIp}>Detectando rede...</option>}
          {networkInterfaces.map((n) => (
            <option key={n.ip} value={n.ip}>
              {n.name} • {n.ip}
            </option>
          ))}
        </select>
      </div>

      {/* PIN Opcional da Sala (disponível em Padrão e Institucional) */}
      <div className="flex flex-col gap-1.5 min-w-[155px] max-w-[200px]">
        <label
          htmlFor="studio-pin-input"
          className="text-[11px] font-medium text-[var(--m3-on-surface-variant)] flex items-center gap-1.5 px-1"
        >
          <KeyRound aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
          PIN da sala (opcional)
        </label>
        <div className="relative flex items-center">
          <input
            id="studio-pin-input"
            type={showPin ? 'text' : 'password'}
            autoComplete="new-password"
            placeholder="Sem PIN"
            className="m3-input rounded-full pr-9 font-mono"
            value={password}
            onChange={(e) => onChangePassword(e.target.value)}
          />
          {password.length > 0 && (
            <button
              type="button"
              aria-pressed={showPin}
              aria-label={showPin ? 'Ocultar PIN da sala' : 'Mostrar PIN da sala'}
              onClick={() => setShowPin((prev) => !prev)}
              className="m3-interactive absolute right-2 w-6 h-6 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] cursor-pointer"
            >
              {showPin ? (
                <EyeOff aria-hidden="true" className="w-3.5 h-3.5" />
              ) : (
                <Eye aria-hidden="true" className="w-3.5 h-3.5" />
              )}
            </button>
          )}
        </div>
      </div>

      {/* Primary Google Blue Pill CTA */}
      <button
        type="button"
        onClick={onStartStream}
        disabled={!canStart || isStarting}
        className="m3-btn-filled rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] px-6 h-11 font-semibold text-sm ml-auto shrink-0"
      >
        {isStarting ? (
          <>
            <Loader2 aria-hidden="true" className="w-4 h-4 animate-spin" />
            Iniciando...
          </>
        ) : (
          <>
            <MonitorUp aria-hidden="true" className="w-4 h-4" />
            Iniciar apresentação
          </>
        )}
      </button>
    </div>
  )
}
