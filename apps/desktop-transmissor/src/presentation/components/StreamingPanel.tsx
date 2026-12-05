import {
  Check,
  Copy,
  Eye,
  EyeOff,
  Hand,
  Lock,
  Monitor,
  QrCode,
  Radio,
  Shield,
  Users,
  Wifi,
  X,
} from 'lucide-react'
import { memo, useMemo, useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import type { RefObject } from 'react'
import type { DesktopSource } from '../../domain/models/DesktopSource'
import type {
  ChatMessage,
  ChatMode,
  RoomState,
  SharedFile,
  ViewerPresence,
} from '../../domain/models/RoomState'
import type { RoomMode } from '../../domain/models/StreamConfig'
import { useCopyFeedback } from '../hooks/useCopyFeedback'
import { CopyableLinkRow } from './CopyableLinkRow'
import { HostInteractionPanel } from './HostInteractionPanel'

const getFpsLabel = (fps: number): string => {
  if (fps <= 15) return `Econômica • ${fps} FPS`
  if (fps >= 60) return `Mais Fluida • ${fps} FPS`
  return `Equilibrada • ${fps} FPS`
}

interface StreamingPanelProps {
  copied: boolean
  copiedIp: boolean
  fps: number
  roomMode: RoomMode
  mdnsUrl: string
  ipUrl: string
  networkName: string
  password: string
  adminToken: string | null
  roomState: RoomState
  messages: ChatMessage[]
  pinnedMessage: ChatMessage | null
  chatMode: ChatMode
  chatPaused: boolean
  files: SharedFile[]
  filesEnabled: boolean
  handQueue: ViewerPresence[]
  selectedSource: string | null
  serverIp: string
  serverPort: number
  sources: DesktopSource[]
  videoRef: RefObject<HTMLVideoElement | null>
  onCopyUrl: () => void
  onCopyIpUrl: () => void
  onSelectSource: (sourceId: string) => void
  onPrivacyShield?: (enabled: boolean) => void
  onSendMessage: (text: string, recipient: 'all' | string) => void
  onPinMessage: (messageId: string | null) => void
  onClearChat: () => void
  onSetChatMode: (mode: ChatMode) => void
  onSetChatPaused: (paused: boolean) => void
  onLowerHand: (enrollment: string) => void
  onLowerAllHands: () => void
  onPickAndAddFiles: () => void
  onRemoveFile: (fileId: string) => void
  onSetFilesEnabled: (enabled: boolean) => void
}

export const StreamingPanel = ({
  copied,
  copiedIp,
  fps,
  roomMode,
  mdnsUrl,
  ipUrl,
  networkName,
  password,
  adminToken,
  roomState,
  messages,
  pinnedMessage,
  chatMode,
  chatPaused,
  files,
  filesEnabled,
  handQueue,
  selectedSource,
  serverIp,
  serverPort,
  sources,
  videoRef,
  onCopyUrl,
  onCopyIpUrl,
  onSelectSource,
  onPrivacyShield,
  onSendMessage,
  onPinMessage,
  onClearChat,
  onSetChatMode,
  onSetChatPaused,
  onLowerHand,
  onLowerAllHands,
  onPickAndAddFiles,
  onRemoveFile,
  onSetFilesEnabled,
}: StreamingPanelProps) => {
  const [isAudienceModalOpen, setIsAudienceModalOpen] = useState(false)
  const [isAdminQrModalOpen, setIsAdminQrModalOpen] = useState(false)
  const [isStudentQrModalOpen, setIsStudentQrModalOpen] = useState(false)
  const adminCopy = useCopyFeedback()

  const handleSetAdminQrModalOpen = (open: boolean) => {
    // O link de admin carrega o token da sala. Enquanto o QR estiver na tela,
    // a transmissão vai para uma tela de espera — setContentProtection sozinho
    // não cobre a captura de tela cheia, que é por onde o QR vazava.
    onPrivacyShield?.(open)

    setIsAdminQrModalOpen(open)
    if (typeof window !== 'undefined' && window.ipcRenderer?.invoke) {
      window.ipcRenderer.invoke('set-content-protection', open).catch(() => {})
    }
  }

  const url = ipUrl || `http://${serverIp}:${serverPort}`
  const friendlyUrl = mdnsUrl || `http://viewsync.local:${serverPort}`
  const adminUrl = adminToken ? `${url}/admin#${adminToken}` : ''

  return (
    <div className="space-y-4 animate-fade-up">
      {/* ── Barra superior ao vivo ──────────────────────────────── */}
      <div className="glass-panel rounded-3xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 border border-white/10">
        {/* Esquerda: AO VIVO + Fluidez + Rede + Senha */}
        <div className="flex flex-wrap items-center gap-2.5">
          <div
            className="flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold tracking-wide"
            style={{
              background: 'rgba(70, 211, 120, 0.14)',
              border: '1px solid rgba(70, 211, 120, 0.3)',
              color: 'var(--vs-live)',
            }}
          >
            <span
              className="w-2 h-2 rounded-full animate-pulse"
              style={{ background: 'var(--vs-live)' }}
            />
            <span>AO VIVO</span>
          </div>

          <span
            className="px-3 py-1 rounded-full text-xs font-medium"
            style={{
              background: 'var(--vs-surface-container)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: 'var(--vs-text-primary)',
            }}
          >
            {getFpsLabel(fps)}
          </span>

          <div
            className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
            style={{
              background: 'var(--vs-surface-container)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
              color: 'var(--vs-text-secondary)',
            }}
          >
            <Wifi className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--vs-primary)' }} />
            <span className="font-medium text-[#e3e3e3]">{networkName}</span>
          </div>

          {password && (
            <div
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs"
              style={{
                background: 'var(--vs-surface-container)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
              }}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" style={{ color: 'var(--vs-primary)' }} />
              <span style={{ color: 'var(--vs-text-secondary)' }}>Senha:</span>
              <span className="font-mono font-semibold text-[#e3e3e3]">{password}</span>
            </div>
          )}
        </div>

        {/* Direita: viewsync.local em destaque + fallback IP */}
        <div className="flex flex-wrap items-center gap-2">
          <div
            className="flex items-center gap-2 pl-3.5 pr-1.5 py-1 rounded-full"
            style={{
              background: 'var(--vs-surface-container)',
              border: '1px solid rgba(168, 199, 250, 0.32)',
            }}
          >
            <span
              className="text-[11px] font-medium hidden sm:inline"
              style={{ color: 'var(--vs-text-secondary)' }}
            >
              Acesso:
            </span>
            <span
              className="font-mono text-xs font-semibold"
              style={{ color: 'var(--vs-primary)' }}
            >
              {friendlyUrl}
            </span>
            <button
              type="button"
              onClick={onCopyUrl}
              title="Copiar link principal (.local)"
              className="px-2.5 py-1 rounded-full text-[11px] font-semibold flex items-center gap-1 transition-m3 cursor-pointer hover:brightness-110 active:scale-95"
              style={{
                background: copied
                  ? 'rgba(70, 211, 120, 0.16)'
                  : 'rgba(168, 199, 250, 0.18)',
                color: copied ? 'var(--vs-live)' : 'var(--vs-primary)',
              }}
            >
              {copied ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>

          <div
            className="flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full"
            style={{
              background: 'var(--vs-surface-container)',
              border: '1px solid rgba(255, 255, 255, 0.08)',
            }}
            title="Endereço IP alternativo caso .local não resolva"
          >
            <span className="text-[11px]" style={{ color: 'var(--vs-text-secondary)' }}>
              IP:
            </span>
            <span className="font-mono text-xs text-[#e3e3e3]/90">{url}</span>
            <button
              type="button"
              onClick={onCopyIpUrl}
              title="Copiar link por IP"
              className="px-2.5 py-1 rounded-full text-[11px] font-medium flex items-center gap-1 transition-m3 cursor-pointer hover:bg-white/10 active:scale-95"
              style={{
                background: copiedIp
                  ? 'rgba(70, 211, 120, 0.14)'
                  : 'rgba(255, 255, 255, 0.06)',
                color: copiedIp ? 'var(--vs-live)' : 'var(--vs-text-secondary)',
              }}
            >
              {copiedIp ? (
                <>
                  <Check className="w-3 h-3" />
                  <span>Copiado!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3 h-3" />
                  <span>Copiar</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>

      {/* ── Métricas + Preview + Painel de Interação ────────────── */}
      <div className="grid grid-cols-1 md:grid-cols-[190px_1fr] gap-4 items-start">
        {/* Coluna lateral de métricas e ações rápidas */}
        <div className="grid grid-cols-2 md:grid-cols-1 gap-3">
          <MetricCard
            icon={<Radio className="w-4 h-4" />}
            label="Na rede"
            value={roomState.connectedCount}
            color="var(--vs-primary)"
            onClick={() => setIsAudienceModalOpen(true)}
          />
          <MetricCard
            icon={<Eye className="w-4 h-4" />}
            label="Assistindo"
            value={roomState.activeViewersCount}
            color="var(--vs-live)"
            onClick={() => setIsAudienceModalOpen(true)}
          />

          <button
            type="button"
            onClick={() => setIsStudentQrModalOpen(true)}
            className="glass-panel rounded-2xl p-3.5 flex items-center gap-3 text-left border border-white/10 hover:border-[#a8c7fa]/40 hover:bg-[#2a2a30] transition-m3 cursor-pointer active:scale-[0.98]"
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(168, 199, 250, 0.14)',
                color: 'var(--vs-primary)',
              }}
            >
              <QrCode className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-[#e3e3e3]">QR do Aluno</span>
              <span className="block text-[11px] truncate" style={{ color: 'var(--vs-text-secondary)' }}>
                Exibir acesso
              </span>
            </div>
          </button>

          {roomMode === 'institutional' && (
            <>
              <button
                type="button"
                onClick={() => handleSetAdminQrModalOpen(true)}
                className="rounded-2xl p-3.5 flex items-center gap-3 text-left transition-m3 cursor-pointer hover:brightness-110 active:scale-[0.98]"
                style={{
                  background: 'var(--vs-primary-container)',
                  border: '1px solid rgba(168, 199, 250, 0.3)',
                  color: 'var(--vs-primary)',
                }}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: 'rgba(168, 199, 250, 0.16)',
                    color: 'var(--vs-primary)',
                  }}
                >
                  <Shield className="w-4 h-4" />
                </div>
                <div className="min-w-0">
                  <span className="block text-xs font-semibold text-[#e3e3e3]">Painel Admin</span>
                  <span className="block text-[11px] truncate" style={{ color: 'var(--vs-primary)' }}>
                    QR protegido
                  </span>
                </div>
              </button>

              <button
                type="button"
                disabled={!adminUrl}
                onClick={() => adminCopy.copy(adminUrl)}
                title="Copiar link do Painel Admin sem exibir o QR na tela"
                className="glass-panel rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 text-left border border-white/10 hover:border-[#a8c7fa]/40 hover:bg-[#2a2a30] transition-m3 cursor-pointer active:scale-[0.98] disabled:opacity-45 disabled:cursor-not-allowed col-span-2 md:col-span-1"
              >
                <div
                  className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                  style={{
                    background: adminCopy.copied
                      ? 'rgba(70, 211, 120, 0.16)'
                      : 'rgba(168, 199, 250, 0.12)',
                    color: adminCopy.copied ? 'var(--vs-live)' : 'var(--vs-primary)',
                  }}
                >
                  {adminCopy.copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                </div>
                <div className="min-w-0">
                  <span
                    className="block text-xs font-semibold truncate"
                    style={{ color: adminCopy.copied ? 'var(--vs-live)' : '#e3e3e3' }}
                  >
                    {adminCopy.copied ? 'Link copiado!' : 'Copiar Link Admin'}
                  </span>
                  <span className="block text-[10px] truncate" style={{ color: 'var(--vs-text-secondary)' }}>
                    Sem exibir QR
                  </span>
                </div>
              </button>
            </>
          )}
        </div>

        {/* Preview + Trocar Fonte + Painel Lateral de Interação */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-4 items-start min-w-0">
          <div className="min-w-0 space-y-4">
            {/* Preview da transmissão */}
            <div
              className="relative rounded-2xl overflow-hidden border border-white/10 shadow-xl"
              style={{
                background: 'var(--vs-surface-stage)',
                aspectRatio: '16/9',
              }}
            >
              <video ref={videoRef} className="w-full h-full object-contain" muted autoPlay playsInline />
              <div
                className="absolute top-3 left-3 flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold"
                style={{
                  background: 'rgba(16, 16, 18, 0.78)',
                  backdropFilter: 'blur(8px)',
                  border: '1px solid rgba(70, 211, 120, 0.35)',
                  color: 'var(--vs-live)',
                }}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full animate-pulse"
                  style={{ background: 'var(--vs-live)' }}
                />
                <span>Transmitindo</span>
              </div>
            </div>

            {/* ── Bandeja de troca de fonte ───────────────────────────── */}
            <div className="glass-panel rounded-2xl p-4 border border-white/10">
              <div className="flex items-center gap-2 mb-3">
                <Monitor className="w-4 h-4" style={{ color: 'var(--vs-primary)' }} />
                <span className="text-xs font-semibold text-[#e3e3e3]">Trocar Fonte</span>
              </div>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {sources.map((source) => {
                  const isActive = selectedSource === source.id
                  return (
                    <button
                      key={source.id}
                      type="button"
                      onClick={() => onSelectSource(source.id)}
                      className={`shrink-0 w-32 rounded-2xl overflow-hidden text-left transition-m3 cursor-pointer active:scale-95 ${
                        isActive ? 'opacity-100' : 'opacity-70 hover:opacity-100'
                      }`}
                      style={{
                        background: 'var(--vs-surface-container)',
                        border: isActive
                          ? '1.5px solid var(--vs-primary)'
                          : '1px solid rgba(255, 255, 255, 0.1)',
                      }}
                    >
                      <img
                        src={source.thumbnail}
                        alt={source.name}
                        className="w-full h-16 object-cover"
                        style={{ background: 'var(--vs-surface-stage)' }}
                      />
                      <div
                        className="px-2.5 py-1.5 text-[11px] font-medium truncate border-t border-white/5"
                        style={{
                          background: isActive ? 'rgba(168, 199, 250, 0.12)' : 'transparent',
                          color: isActive ? 'var(--vs-primary)' : 'var(--vs-text-secondary)',
                        }}
                      >
                        {source.name}
                      </div>
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <HostInteractionPanel
            viewers={roomState.viewers}
            handQueue={handQueue}
            messages={messages}
            pinnedMessage={pinnedMessage}
            chatMode={chatMode}
            chatPaused={chatPaused}
            files={files}
            filesEnabled={filesEnabled}
            onSendMessage={onSendMessage}
            onPinMessage={onPinMessage}
            onClearChat={onClearChat}
            onSetChatMode={onSetChatMode}
            onSetChatPaused={onSetChatPaused}
            onLowerHand={onLowerHand}
            onLowerAllHands={onLowerAllHands}
            onPickAndAddFiles={onPickAndAddFiles}
            onRemoveFile={onRemoveFile}
            onSetFilesEnabled={onSetFilesEnabled}
          />
        </div>
      </div>

      {isAudienceModalOpen && (
        <AudienceModal
          connectedCount={roomState.connectedCount}
          activeViewersCount={roomState.activeViewersCount}
          totalUniqueCount={roomState.totalUniqueCount}
          viewers={roomState.viewers}
          onClose={() => setIsAudienceModalOpen(false)}
        />
      )}

      {isAdminQrModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl flex flex-col items-center gap-4 max-w-sm w-full relative animate-scale-in">
            <button
              type="button"
              onClick={() => handleSetAdminQrModalOpen(false)}
              aria-label="Fechar Painel Admin"
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              style={{ color: 'var(--vs-text-secondary)' }}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1 pt-1">
              <div className="flex items-center justify-center gap-2">
                <Shield className="w-5 h-5" style={{ color: 'var(--vs-primary)' }} />
                <h2 className="text-base font-bold text-[#e3e3e3]">Painel Admin</h2>
              </div>
              <p className="text-xs" style={{ color: 'var(--vs-text-secondary)' }}>
                Escaneie com seu celular para gerenciar a sala
              </p>
            </div>

            <div
              className="px-3 py-1.5 rounded-full text-[11px] font-medium text-center"
              style={{
                background: 'rgba(249, 171, 0, 0.12)',
                border: '1px solid rgba(249, 171, 0, 0.28)',
                color: 'var(--vs-hand)',
              }}
            >
              Transmissão pausada automaticamente enquanto visível
            </div>

            {adminUrl ? (
              <>
                <div className="p-3.5 bg-white rounded-2xl shadow-sm">
                  <QRCodeSVG value={adminUrl} size={192} fgColor="#101012" bgColor="#ffffff" />
                </div>

                <CopyableLinkRow
                  label="Link de administração"
                  value={adminUrl}
                  copied={adminCopy.copied}
                  onCopy={() => adminCopy.copy(adminUrl)}
                  variant="primary"
                />
              </>
            ) : (
              <p className="text-xs py-6 text-center" style={{ color: 'var(--vs-text-secondary)' }}>
                Token de administração ainda não disponível.
              </p>
            )}
          </div>
        </div>
      )}

      {isStudentQrModalOpen && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
          <div className="glass-panel rounded-3xl p-6 border border-white/10 shadow-2xl flex flex-col items-center gap-4 max-w-sm w-full relative animate-scale-in">
            <button
              type="button"
              onClick={() => setIsStudentQrModalOpen(false)}
              aria-label="Fechar QR do Aluno"
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
              style={{ color: 'var(--vs-text-secondary)' }}
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1 pt-1">
              <div className="flex items-center justify-center gap-2">
                <QrCode className="w-5 h-5" style={{ color: 'var(--vs-primary)' }} />
                <h2 className="text-base font-bold text-[#e3e3e3]">Acesso do Aluno</h2>
              </div>
              <p className="text-xs" style={{ color: 'var(--vs-text-secondary)' }}>
                Escaneie ou copie o endereço para entrar na aula
              </p>
            </div>

            <div className="p-3.5 bg-white rounded-2xl shadow-sm">
              <QRCodeSVG value={url} size={208} fgColor="#101012" bgColor="#ffffff" />
            </div>

            <div className="w-full space-y-2">
              <CopyableLinkRow
                label="Endereço principal"
                value={friendlyUrl}
                copied={copied}
                onCopy={onCopyUrl}
                variant="primary"
              />

              <CopyableLinkRow
                label="IP alternativo"
                value={url}
                copied={copiedIp}
                onCopy={onCopyIpUrl}
                variant="subtle"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

const MetricCard = ({
  icon,
  label,
  value,
  color,
  onClick,
}: {
  icon: React.ReactNode
  label: string
  value: number
  color: string
  onClick?: () => void
}) => (
  <button
    type="button"
    onClick={onClick}
    className="glass-panel rounded-2xl p-4 flex flex-col gap-1.5 text-left border border-white/10 hover:border-white/20 hover:bg-[#2a2a30] transition-m3 cursor-pointer active:scale-[0.98]"
  >
    <div
      className="flex items-center gap-1.5 text-xs font-medium"
      style={{ color: 'var(--vs-text-secondary)' }}
    >
      <span style={{ color }}>{icon}</span>
      <span>{label}</span>
    </div>
    <div className="text-2xl font-bold leading-none font-mono" style={{ color }}>
      {value}
    </div>
  </button>
)

// Linha individual de viewer — memo evita re-render quando outros viewers mudam
const ViewerRow = memo(({ viewer }: { viewer: RoomState['viewers'][number] }) => (
  <div
    className="rounded-2xl px-4 py-3 flex items-center justify-between gap-3"
    style={{
      background: 'var(--vs-surface-container)',
      border: '1px solid rgba(255, 255, 255, 0.08)',
    }}
  >
    <div className="min-w-0">
      <div className="flex items-center gap-1.5">
        <span className="text-sm font-semibold text-[#e3e3e3] truncate">{viewer.name}</span>
        {viewer.handRaisedAt != null && (
          <span
            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0"
            style={{
              background: 'rgba(249, 171, 0, 0.16)',
              color: 'var(--vs-hand)',
            }}
          >
            <Hand className="w-3 h-3" />
            Mão levantada
          </span>
        )}
      </div>
      <div className="text-xs" style={{ color: 'var(--vs-text-secondary)' }}>
        Matrícula: {viewer.enrollment}
        {viewer.isAuthorized === false
          ? ' • Não autenticado'
          : viewer.isOnline === false
            ? ' • Desconectado'
            : ''}
      </div>
    </div>

    <div
      className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium shrink-0"
      style={{
        background: viewer.isViewing ? 'rgba(70, 211, 120, 0.14)' : 'rgba(255, 255, 255, 0.06)',
        border: `1px solid ${viewer.isViewing ? 'rgba(70, 211, 120, 0.3)' : 'rgba(255, 255, 255, 0.08)'}`,
        color: viewer.isViewing ? 'var(--vs-live)' : 'var(--vs-text-secondary)',
      }}
    >
      {viewer.isViewing ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
      <span>{viewer.isViewing ? 'Vendo' : 'Conectado'}</span>
    </div>
  </div>
))

// AudienceModal — memo evita re-render quando props não mudaram
const AudienceModal = memo(({
  connectedCount,
  activeViewersCount,
  totalUniqueCount,
  viewers,
  onClose,
}: {
  connectedCount: number
  activeViewersCount: number
  totalUniqueCount?: number
  viewers: RoomState['viewers']
  onClose: () => void
}) => {
  // useMemo: ordena viewers apenas quando a lista mudar, não a cada render do pai
  const sortedViewers = useMemo(
    () =>
      [...viewers].sort((a, b) => {
        // Quem NÃO está vendo aparece primeiro (atenção do professor)
        if (!a.isViewing && b.isViewing) return -1
        if (a.isViewing && !b.isViewing) return 1
        return a.name.localeCompare(b.name)
      }),
    [viewers]
  )

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in">
      <div className="glass-panel w-full max-w-2xl rounded-3xl overflow-hidden border border-white/10 shadow-2xl animate-scale-in">
        <div
          className="flex items-center justify-between px-6 py-4"
          style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}
        >
          <div className="flex items-center gap-2.5">
            <Users className="w-4 h-4" style={{ color: 'var(--vs-primary)' }} />
            <h3 className="text-sm font-bold text-[#e3e3e3]">Audiência em Tempo Real</h3>
          </div>
          <button
            type="button"
            aria-label="Fechar audiência"
            className="p-1.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
            onClick={onClose}
            style={{ color: 'var(--vs-text-secondary)' }}
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div
          className="px-6 py-3 flex flex-wrap items-center gap-3 text-xs"
          style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}
        >
          <span
            className="px-3 py-1 rounded-full font-medium"
            style={{
              background: 'var(--vs-surface-container)',
              color: 'var(--vs-text-secondary)',
            }}
          >
            Conectados: <strong className="text-[#a8c7fa] font-mono">{connectedCount}</strong>
          </span>
          <span
            className="px-3 py-1 rounded-full font-medium"
            style={{
              background: 'rgba(70, 211, 120, 0.12)',
              color: 'var(--vs-live)',
            }}
          >
            Assistindo: <strong className="font-mono">{activeViewersCount}</strong>
          </span>
          {totalUniqueCount != null && (
            <span
              className="px-3 py-1 rounded-full font-medium"
              style={{
                background: 'var(--vs-surface-container)',
                color: 'var(--vs-text-secondary)',
              }}
            >
              Únicos: <strong className="text-[#e3e3e3] font-mono">{totalUniqueCount}</strong>
            </span>
          )}
        </div>

        <div className="max-h-[420px] overflow-y-auto p-5 space-y-2">
          {sortedViewers.length === 0 ? (
            <div
              className="rounded-2xl px-4 py-6 text-center text-xs"
              style={{
                background: 'var(--vs-surface-container)',
                border: '1px solid rgba(255, 255, 255, 0.08)',
                color: 'var(--vs-text-secondary)',
              }}
            >
              Nenhum aluno conectado no momento.
            </div>
          ) : (
            sortedViewers.map((viewer) => (
              <ViewerRow key={viewer.socketId ?? viewer.enrollment} viewer={viewer} />
            ))
          )}
        </div>
      </div>
    </div>
  )
})
