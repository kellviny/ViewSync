'use client'

import { useState } from 'react'
import {
  AlertCircle,
  ArrowRight,
  Eye,
  EyeOff,
  GraduationCap,
  IdCard,
  KeyRound,
  UserRound,
} from 'lucide-react'

export type ViewerIdentityModalProps = {
  isInstitutional: boolean
  isConnected?: boolean
  isStreaming?: boolean
  connectedCount?: number
  viewerEnrollment: string
  viewerName: string
  error: string
  passwordValue: string
  roomHasPassword: boolean
  onEnrollmentChange: (value: string) => void
  onNameChange: (value: string) => void
  onPasswordChange: (value: string) => void
  onContinue: () => void
}

export const ViewerIdentityModal = ({
  isInstitutional,
  isConnected = true,
  isStreaming = false,
  connectedCount = 0,
  viewerEnrollment,
  viewerName,
  error,
  passwordValue,
  roomHasPassword,
  onEnrollmentChange,
  onNameChange,
  onPasswordChange,
  onContinue,
}: ViewerIdentityModalProps) => {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <div className="w-full max-w-md mx-auto px-4 m3-animate-in">
      <div className="bg-[var(--m3-surface-container)] rounded-[28px] border border-[var(--m3-outline-variant)]/50 p-7 sm:p-8 shadow-2xl">
        {/* Status Chips Row */}
        <div className="flex flex-wrap items-center gap-2 mb-5">
          {!isConnected ? (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-[var(--m3-warning-container)]/70 text-[var(--m3-warning)] border border-[var(--m3-warning)]/30">
              <span className="w-2 h-2 rounded-full bg-[var(--m3-warning)]" aria-hidden="true" />
              <span>Conectando à sala...</span>
            </span>
          ) : isStreaming ? (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-[var(--m3-live-container)] text-[var(--m3-live)] border border-[var(--m3-live)]/30">
              <span className="w-2 h-2 rounded-full bg-[var(--m3-live)]" aria-hidden="true" />
              <span>
                Transmitindo agora{connectedCount > 0 ? ` • ${connectedCount} na sala` : ''}
              </span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)]/50">
              <span
                className="w-2 h-2 rounded-full bg-[var(--m3-on-surface-variant)]"
                aria-hidden="true"
              />
              <span>Sala em espera</span>
            </span>
          )}

          {isInstitutional && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]">
              <GraduationCap className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Modo Institucional</span>
            </span>
          )}
        </div>

        {/* Heading */}
        <div className="mb-6">
          <h2 className="text-2xl font-semibold text-[var(--m3-on-surface)] tracking-tight">
            Pronto para participar?
          </h2>
          <p className="text-sm mt-1.5 text-[var(--m3-on-surface-variant)] leading-relaxed">
            {isInstitutional
              ? 'Informe sua matrícula e nome completo para registrar presença na aula.'
              : 'Informe como você deseja aparecer na sala de aula local.'}
          </p>
        </div>

        {/* Entry Form */}
        <form
          onSubmit={(event) => {
            event.preventDefault()
            onContinue()
          }}
          className="space-y-4"
          noValidate
        >
          {isInstitutional && (
            <div className="space-y-1.5">
              <label
                htmlFor="viewer-enrollment"
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--m3-on-surface-variant)]"
              >
                <IdCard className="w-4 h-4 text-[var(--m3-primary)]" aria-hidden="true" />
                <span>Matrícula</span>
              </label>
              <input
                id="viewer-enrollment"
                type="text"
                placeholder="Ex: 2024123ABCD1234"
                className="m3-input font-mono uppercase tracking-wide"
                value={viewerEnrollment}
                onChange={(event) => onEnrollmentChange(event.target.value)}
                maxLength={15}
                autoComplete="off"
                spellCheck={false}
                autoFocus
              />
              <p className="text-[11px] text-[var(--m3-outline)]">
                Formato institucional: <span className="font-mono">AAAA999LLLL9999</span>
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="viewer-name"
              className="flex items-center gap-1.5 text-xs font-medium text-[var(--m3-on-surface-variant)]"
            >
              <UserRound className="w-4 h-4 text-[var(--m3-primary)]" aria-hidden="true" />
              <span>{isInstitutional ? 'Nome completo' : 'Seu nome'}</span>
            </label>
            <input
              id="viewer-name"
              type="text"
              placeholder={isInstitutional ? 'Ex: Maria Clara Souza' : 'Ex: João Silva'}
              className="m3-input"
              value={viewerName}
              onChange={(event) => onNameChange(event.target.value)}
              maxLength={80}
              autoComplete="name"
              autoFocus={!isInstitutional}
            />
          </div>

          {roomHasPassword && (
            <div className="space-y-1.5">
              <label
                htmlFor="viewer-room-password"
                className="flex items-center gap-1.5 text-xs font-medium text-[var(--m3-on-surface-variant)]"
              >
                <KeyRound className="w-4 h-4 text-[var(--m3-primary)]" aria-hidden="true" />
                <span>Senha da sala</span>
              </label>
              <div className="relative flex items-center">
                <input
                  id="viewer-room-password"
                  type={showPassword ? 'text' : 'password'}
                  placeholder="Digite a senha informada pelo professor"
                  className="m3-input pr-12"
                  value={passwordValue}
                  onChange={(event) => onPasswordChange(event.target.value)}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  title={showPassword ? 'Ocultar senha' : 'Mostrar senha'}
                  className="absolute right-1 min-w-11 min-h-11 rounded-full inline-flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)] cursor-pointer"
                >
                  {showPassword ? (
                    <EyeOff className="w-4 h-4" aria-hidden="true" />
                  ) : (
                    <Eye className="w-4 h-4" aria-hidden="true" />
                  )}
                </button>
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 py-3 px-4 rounded-2xl text-xs font-medium bg-[var(--m3-error-container)]/75 border border-[var(--m3-error)]/40 text-[var(--m3-error)]"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
              <span>{error}</span>
            </div>
          )}

          <div className="pt-2">
            <button
              type="submit"
              className="m3-btn-filled w-full min-h-12 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] font-semibold text-sm"
            >
              <span>Participar agora</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
