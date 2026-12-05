import {
  AppWindow,
  Check,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Monitor,
  QrCode,
  Shield,
  Smartphone,
  Users,
  Wifi,
} from 'lucide-react'
import { memo, useEffect, useMemo, useState } from 'react'
import type { RefObject } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import type { DesktopSource } from '../../domain/models/DesktopSource'
import type { RoomState } from '../../domain/models/RoomState'
import type { AppMode } from '../../domain/models/StreamConfig'
import type { CopyTarget } from '../hooks/useTransmissorController'
import { ModalDialog } from './ModalDialog'

export type StreamingPanelProps = {
  appMode: AppMode
  copied: boolean
  copiedTarget: CopyTarget
  fps: number
  ipUrl: string
  mdnsUrl: string
  mdnsActive: boolean
  networkName: string
  password: string
  adminToken: string | null
  roomState: RoomState
  selectedSource: string | null
  serverHostname: string
  serverIp: string
  serverPort: number
  sources: DesktopSource[]
  videoRef: RefObject<HTMLVideoElement | null>
  onCopyUrl: (targetUrl?: string, target?: CopyTarget) => void
  onSelectSource: (sourceId: string) => void
  onPrivacyShield?: (enabled: boolean) => void
}

export const StreamingPanel = ({
  copied,
  copiedTarget,
  fps,
  ipUrl,
  mdnsUrl,
  mdnsActive,
  networkName,
  password,
  adminToken,
  roomState,
  selectedSource,
  serverHostname,
  serverIp,
  serverPort,
  sources,
  videoRef,
  onCopyUrl,
  onSelectSource,
  onPrivacyShield,
}: StreamingPanelProps) => {
  const [isAudienceModalOpen, setIsAudienceModalOpen] = useState(false)
  const [isAdminQrModalOpen, setIsAdminQrModalOpen] = useState(false)
  const [isStudentQrModalOpen, setIsStudentQrModalOpen] = useState(false)
  const [studentQrMode, setStudentQrMode] = useState<'ip' | 'mdns'>('ip')

  const handleSetAdminQrModalOpen = (open: boolean) => {
    setIsAdminQrModalOpen(open)
    onPrivacyShield?.(open)
  }

  useEffect(() => {
    return () => {
      onPrivacyShield?.(false)
    }
  }, [onPrivacyShield])

  const effectiveIpUrl = ipUrl || `http://${serverIp}:${serverPort}`
  const effectiveMdnsUrl = mdnsUrl || `http://${serverHostname || 'viewsync.local'}:${serverPort}`
  const mdnsHostLabel = `${serverHostname || 'viewsync.local'}:${serverPort}`
  const ipHostLabel = `${serverIp}:${serverPort}`
  const adminUrl = adminToken ? `${effectiveIpUrl}/admin#${adminToken}` : `${effectiveIpUrl}/admin`

  const isMdnsCopied = copied && copiedTarget === 'mdns'
  const isIpCopied = copied && copiedTarget === 'ip'
  const isAdminCopied = copied && copiedTarget === 'admin'

  const activeSourceName = useMemo(() => {
    return sources.find((s) => s.id === selectedSource)?.name ?? 'Tela compartilhada'
  }, [sources, selectedSource])

  return (
    <div className="space-y-4">
      {/* ── Top M3 Live Control Bar ───────────────────────────── */}
      <div
        role="toolbar"
        aria-label="Controles da apresentação ao vivo"
        className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/50 px-5 py-3 flex flex-wrap items-center justify-between gap-3"
      >
        {/* Left: Live badge + FPS + Network + PIN */}
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="inline-flex items-center gap-2 h-8 px-3 rounded-full text-xs font-semibold bg-[var(--m3-live-solid)]/20 text-[var(--m3-live)] border border-[var(--m3-live)]/35">
            <span
              aria-hidden="true"
              className="w-2 h-2 rounded-full bg-[var(--m3-live)] m3-live-dot"
            />
            Ao vivo
          </span>

          <span className="inline-flex items-center h-8 px-2.5 rounded-full text-xs font-mono font-medium bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface-variant)] border border-[var(--m3-outline-variant)]/45">
            {fps} FPS
          </span>

          <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)]/45">
            <Wifi aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-live)]" />
            {networkName}
          </span>

          {password && (
            <span className="inline-flex items-center gap-1.5 h-8 px-3 rounded-full text-xs font-medium bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)]/45">
              <KeyRound aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
              <span className="text-[var(--m3-on-surface-variant)]">PIN:</span>
              <span className="font-mono font-semibold">{password}</span>
            </span>
          )}
        </div>

        {/* Right: Dual copy pills + QR Aluno + Painel Mobile (/admin) */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onCopyUrl(effectiveMdnsUrl, 'mdns')}
            aria-label={`Copiar domínio amigável ${mdnsHostLabel}`}
            className={`m3-interactive inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-mono font-medium border cursor-pointer ${
              mdnsActive
                ? 'bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-primary)] border-[var(--m3-outline-variant)]/65'
                : 'bg-[var(--m3-surface-container-low)]/60 text-[var(--m3-on-surface-variant)] border-[var(--m3-outline-variant)]/40 opacity-75'
            }`}
          >
            <span>{mdnsHostLabel}</span>
            {isMdnsCopied ? (
              <Check aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-live)]" />
            ) : (
              <Copy aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => onCopyUrl(effectiveIpUrl, 'ip')}
            aria-label={`Copiar endereço IP direto ${ipHostLabel}`}
            className="m3-interactive inline-flex items-center gap-1.5 h-9 px-3 rounded-full text-xs font-mono font-medium bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-surface-container-high)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)]/65 cursor-pointer"
          >
            <span>{ipHostLabel}</span>
            {isIpCopied ? (
              <Check aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-live)]" />
            ) : (
              <Copy aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-on-surface-variant)]" />
            )}
          </button>

          <button
            type="button"
            onClick={() => setIsStudentQrModalOpen(true)}
            className="m3-interactive inline-flex items-center gap-1.5 h-9 px-3.5 rounded-full text-xs font-medium bg-[var(--m3-surface-container-high)] hover:bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface)] border border-[var(--m3-outline-variant)]/60 cursor-pointer"
          >
            <QrCode aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-primary)]" />
            QR Aluno
          </button>

          {adminToken && (
            <button
              type="button"
              onClick={() => handleSetAdminQrModalOpen(true)}
              className="m3-btn-tonal h-9 px-4 text-xs font-semibold"
            >
              <Smartphone aria-hidden="true" className="w-3.5 h-3.5" />
              Painel Mobile (/admin)
            </button>
          )}
        </div>
      </div>

      {/* ── Main Stage + Side Audience Metrics ────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-[1fr_230px] gap-4 items-stretch">
        {/* 16:9 Stage Preview */}
        <div className="relative rounded-3xl overflow-hidden bg-[var(--m3-surface-dim)] border border-[var(--m3-outline-variant)]/55 aspect-video">
          <video
            ref={videoRef}
            aria-label={`Pré-visualização ao vivo: ${activeSourceName}`}
            className="w-full h-full object-contain"
            muted
            autoPlay
            playsInline
          />

          <div className="absolute top-3.5 left-3.5 inline-flex items-center gap-2 h-7 px-3 rounded-full bg-[#131314]/85 backdrop-blur-sm border border-[var(--m3-outline-variant)]/60 text-xs font-medium text-[var(--m3-on-surface)] max-w-[75%]">
            <span aria-hidden="true" className="w-2 h-2 rounded-full bg-[var(--m3-live)] shrink-0" />
            <span className="truncate">{activeSourceName}</span>
          </div>
        </div>

        {/* Right M3 Tonal Metric Cards */}
        <div className="flex flex-col gap-3">
          <MetricCard
            icon={<Users aria-hidden="true" className="w-4 h-4" />}
            label="Na sala"
            helper="Ver participantes conectados"
            value={roomState.connectedCount}
            tone="primary"
            onClick={() => setIsAudienceModalOpen(true)}
          />

          <MetricCard
            icon={<Eye aria-hidden="true" className="w-4 h-4" />}
            label="Focados na aula"
            helper="Com a aba visível agora"
            value={roomState.activeViewersCount}
            tone="live"
            onClick={() => setIsAudienceModalOpen(true)}
          />

          <button
            type="button"
            onClick={() => setIsStudentQrModalOpen(true)}
            className="m3-interactive rounded-3xl p-4 bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)]/50 flex items-center gap-3 text-left cursor-pointer mt-auto"
          >
            <div
              aria-hidden="true"
              className="w-10 h-10 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0"
            >
              <QrCode className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-[var(--m3-on-surface)]">
                Projetar QR Code
              </span>
              <span className="block text-[11px] text-[var(--m3-on-surface-variant)] truncate">
                Exibir acesso para a turma
              </span>
            </div>
          </button>
        </div>
      </div>

      {/* ── Bottom Horizontal M3 Source-Switcher Carousel ─────── */}
      <section
        aria-labelledby="live-source-switcher-heading"
        className="rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/50 p-4 space-y-3"
      >
        <div className="flex items-center justify-between gap-2">
          <h2
            id="live-source-switcher-heading"
            className="text-xs font-semibold text-[var(--m3-on-surface)] flex items-center gap-2"
          >
            <Monitor aria-hidden="true" className="w-4 h-4 text-[var(--m3-primary)]" />
            Trocar tela/janela em tempo real
          </h2>
          <span className="text-[11px] text-[var(--m3-on-surface-variant)]">
            {sources.length} {sources.length === 1 ? 'fonte disponível' : 'fontes disponíveis'}
          </span>
        </div>

        <div className="flex gap-3 overflow-x-auto pb-1">
          {sources.map((source) => {
            const isActive = selectedSource === source.id
            const isWindow = source.id.startsWith('window:')
            const SourceIcon = isWindow ? AppWindow : Monitor

            return (
              <button
                key={source.id}
                type="button"
                aria-pressed={isActive}
                onClick={() => onSelectSource(source.id)}
                className={`m3-interactive shrink-0 w-40 rounded-2xl overflow-hidden text-left cursor-pointer ${
                  isActive
                    ? 'bg-[var(--m3-surface-container-high)] ring-2 ring-[var(--m3-primary)] border border-transparent'
                    : 'bg-[var(--m3-surface-container-low)] hover:bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)]/45 opacity-80 hover:opacity-100'
                }`}
              >
                <div className="relative aspect-video bg-[var(--m3-surface-dim)] overflow-hidden">
                  <img
                    src={source.thumbnail}
                    alt={`Alternar para ${source.name}`}
                    className="w-full h-full object-contain"
                  />
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] flex items-center justify-center"
                    >
                      <Check className="w-3 h-3 stroke-[2.5]" />
                    </span>
                  )}
                </div>
                <div className="px-2.5 py-2 flex items-center gap-1.5">
                  <SourceIcon
                    aria-hidden="true"
                    className={`w-3.5 h-3.5 shrink-0 ${
                      isActive
                        ? 'text-[var(--m3-primary)]'
                        : 'text-[var(--m3-on-surface-variant)]'
                    }`}
                  />
                  <span
                    className={`text-[11px] truncate ${
                      isActive
                        ? 'font-semibold text-[var(--m3-on-surface)]'
                        : 'font-medium text-[var(--m3-on-surface-variant)]'
                    }`}
                  >
                    {source.name}
                  </span>
                </div>
              </button>
            )
          })}
        </div>
      </section>

      {/* ── Audience Native <dialog> Modal ────────────────────── */}
      <AudienceModal
        open={isAudienceModalOpen}
        connectedCount={roomState.connectedCount}
        activeViewersCount={roomState.activeViewersCount}
        viewers={roomState.viewers}
        onClose={() => setIsAudienceModalOpen(false)}
      />

      {/* ── Student QR Native <dialog> Modal ──────────────────── */}
      <ModalDialog
        open={isStudentQrModalOpen}
        onClose={() => setIsStudentQrModalOpen(false)}
        title="Acesso dos alunos"
        subtitle="Escaneie o QR Code ou digite um dos endereços na rede local"
        icon={<QrCode className="w-4 h-4" />}
        maxWidthClass="max-w-sm"
      >
        <div className="flex flex-col items-center gap-4">
          <div
            role="toolbar"
            aria-label="Tipo de endereço no QR Code"
            className="inline-flex p-1 rounded-full bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/55"
          >
            <button
              type="button"
              aria-pressed={studentQrMode === 'ip'}
              onClick={() => setStudentQrMode('ip')}
              className={`m3-interactive h-8 px-3.5 rounded-full text-xs font-medium cursor-pointer ${
                studentQrMode === 'ip'
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold'
                  : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              IP Direto
            </button>
            <button
              type="button"
              aria-pressed={studentQrMode === 'mdns'}
              onClick={() => setStudentQrMode('mdns')}
              className={`m3-interactive h-8 px-3.5 rounded-full text-xs font-medium cursor-pointer ${
                studentQrMode === 'mdns'
                  ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold'
                  : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
              }`}
            >
              viewsync.local
            </button>
          </div>

          <div className="p-4 bg-white rounded-2xl shadow-sm">
            <QRCodeSVG
              value={studentQrMode === 'mdns' ? effectiveMdnsUrl : effectiveIpUrl}
              size={208}
            />
          </div>

          <div className="w-full space-y-2">
            <button
              type="button"
              onClick={() => onCopyUrl(effectiveMdnsUrl, 'mdns')}
              className="m3-interactive w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-highest)] border border-[var(--m3-outline-variant)]/55 cursor-pointer"
            >
              <div className="text-left min-w-0">
                <span className="block text-[10px] font-medium text-[var(--m3-on-surface-variant)]">
                  Domínio amigável (mDNS)
                </span>
                <span className="block text-xs font-mono font-semibold text-[var(--m3-primary)] truncate">
                  {effectiveMdnsUrl}
                </span>
              </div>
              {isMdnsCopied ? (
                <Check aria-hidden="true" className="w-4 h-4 text-[var(--m3-live)] shrink-0" />
              ) : (
                <Copy
                  aria-hidden="true"
                  className="w-4 h-4 text-[var(--m3-on-surface-variant)] shrink-0"
                />
              )}
            </button>

            <button
              type="button"
              onClick={() => onCopyUrl(effectiveIpUrl, 'ip')}
              className="m3-interactive w-full flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-2xl bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-highest)] border border-[var(--m3-outline-variant)]/55 cursor-pointer"
            >
              <div className="text-left min-w-0">
                <span className="block text-[10px] font-medium text-[var(--m3-on-surface-variant)]">
                  IP Direto (Universal)
                </span>
                <span className="block text-xs font-mono font-semibold text-[var(--m3-on-surface)] truncate">
                  {effectiveIpUrl}
                </span>
              </div>
              {isIpCopied ? (
                <Check aria-hidden="true" className="w-4 h-4 text-[var(--m3-live)] shrink-0" />
              ) : (
                <Copy
                  aria-hidden="true"
                  className="w-4 h-4 text-[var(--m3-on-surface-variant)] shrink-0"
                />
              )}
            </button>
          </div>
        </div>
      </ModalDialog>

      {/* ── Admin QR Native <dialog> Modal (with Privacy Shield) ─ */}
      <ModalDialog
        open={isAdminQrModalOpen}
        onClose={() => handleSetAdminQrModalOpen(false)}
        title="Painel Mobile (/admin)"
        subtitle="Escaneie com seu celular para acompanhar a sala remotamente"
        icon={<Shield className="w-4 h-4" />}
        maxWidthClass="max-w-sm"
      >
        <div className="flex flex-col items-center gap-4">
          <div className="w-full rounded-2xl px-3.5 py-2.5 bg-[var(--m3-warning-container)]/75 border border-[var(--m3-warning)]/35 text-xs text-[var(--m3-warning)] flex items-center gap-2.5">
            <Shield aria-hidden="true" className="w-4 h-4 shrink-0" />
            <span>
              Vídeo em pausa para os alunos enquanto este QR privado está aberto.
            </span>
          </div>

          <div className="p-4 bg-white rounded-2xl shadow-sm">
            <QRCodeSVG value={adminUrl} size={200} />
          </div>

          <button
            type="button"
            onClick={() => onCopyUrl(adminUrl, 'admin')}
            className="m3-btn-tonal w-full h-10 px-4 text-xs font-semibold"
          >
            {isAdminCopied ? (
              <>
                <Check aria-hidden="true" className="w-4 h-4 text-[var(--m3-live)]" />
                Link administrativo copiado
              </>
            ) : (
              <>
                <Copy aria-hidden="true" className="w-4 h-4" />
                Copiar link privado (/admin)
              </>
            )}
          </button>
        </div>
      </ModalDialog>
    </div>
  )
}

const MetricCard = ({
  icon,
  label,
  helper,
  value,
  tone,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  helper: string
  value: number
  tone: 'primary' | 'live'
  onClick: () => void
}) => {
  const isLive = tone === 'live'
  return (
    <button
      type="button"
      onClick={onClick}
      className="m3-interactive rounded-3xl p-4 bg-[var(--m3-surface-container)] hover:bg-[var(--m3-surface-container-high)] border border-[var(--m3-outline-variant)]/50 flex flex-col gap-2.5 text-left cursor-pointer"
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[var(--m3-on-surface-variant)]">{label}</span>
        <span
          aria-hidden="true"
          className={`w-7 h-7 rounded-full flex items-center justify-center ${
            isLive
              ? 'bg-[var(--m3-live-solid)]/25 text-[var(--m3-live)]'
              : 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]'
          }`}
        >
          {icon}
        </span>
      </div>

      <div
        className={`text-3xl font-semibold font-mono leading-none ${
          isLive ? 'text-[var(--m3-live)]' : 'text-[var(--m3-on-surface)]'
        }`}
      >
        {value}
      </div>

      <span className="text-[11px] text-[var(--m3-on-surface-variant)]">{helper}</span>
    </button>
  )
}

const ViewerRow = memo(({ viewer }: { viewer: RoomState['viewers'][number] }) => (
  <li className="rounded-2xl px-4 py-3 bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/45 flex items-center justify-between gap-3">
    <div className="min-w-0">
      <div className="text-sm font-medium text-[var(--m3-on-surface)] truncate">{viewer.name}</div>
      <div className="text-xs font-mono text-[var(--m3-on-surface-variant)] truncate">
        {viewer.enrollment}
        {viewer.isAuthorized === false ? ' • Aguardando autenticação' : ''}
      </div>
    </div>

    <span
      className={`inline-flex items-center gap-1.5 h-7 px-3 rounded-full text-xs font-medium shrink-0 ${
        viewer.isViewing
          ? 'bg-[var(--m3-live-solid)]/20 text-[var(--m3-live)] border border-[var(--m3-live)]/30'
          : 'bg-[var(--m3-warning-container)]/65 text-[var(--m3-warning)] border border-[var(--m3-warning)]/25'
      }`}
    >
      {viewer.isViewing ? (
        <Eye aria-hidden="true" className="w-3.5 h-3.5" />
      ) : (
        <EyeOff aria-hidden="true" className="w-3.5 h-3.5" />
      )}
      {viewer.isViewing ? 'Focado na aula' : 'Fora da aba'}
    </span>
  </li>
))

const AudienceModal = memo(
  ({
    open,
    connectedCount,
    activeViewersCount,
    viewers,
    onClose,
  }: {
    open: boolean
    connectedCount: number
    activeViewersCount: number
    viewers: RoomState['viewers']
    onClose: () => void
  }) => {
    const sortedViewers = useMemo(
      () =>
        [...viewers].sort((a, b) => {
          if (!a.isViewing && b.isViewing) return -1
          if (a.isViewing && !b.isViewing) return 1
          return a.name.localeCompare(b.name)
        }),
      [viewers],
    )

    const awayCount = Math.max(0, connectedCount - activeViewersCount)

    return (
      <ModalDialog
        open={open}
        onClose={onClose}
        title="Participantes em tempo real"
        subtitle="Acompanhamento de presença e foco na apresentação"
        icon={<Users className="w-4 h-4" />}
        maxWidthClass="max-w-xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-medium">
              Na sala: <strong className="font-mono">{connectedCount}</strong>
            </span>
            <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[var(--m3-live-solid)]/20 text-[var(--m3-live)] border border-[var(--m3-live)]/30 font-medium">
              Focados na aula: <strong className="font-mono">{activeViewersCount}</strong>
            </span>
            {awayCount > 0 && (
              <span className="inline-flex items-center gap-1.5 h-7 px-3 rounded-full bg-[var(--m3-warning-container)]/65 text-[var(--m3-warning)] font-medium">
                Fora da aba: <strong className="font-mono">{awayCount}</strong>
              </span>
            )}
          </div>

          {sortedViewers.length === 0 ? (
            <div className="rounded-2xl px-4 py-8 text-center text-sm text-[var(--m3-on-surface-variant)] bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/45">
              Nenhum aluno conectado à sala neste momento.
            </div>
          ) : (
            <ul role="list" className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
              {sortedViewers.map((viewer) => (
                <ViewerRow key={viewer.enrollment || viewer.socketId} viewer={viewer} />
              ))}
            </ul>
          )}
        </div>
      </ModalDialog>
    )
  },
)
