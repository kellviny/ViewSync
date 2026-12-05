import {
  Activity,
  Check,
  Copy,
  Eye,
  EyeOff,
  Hand,
  Lock,
  LockOpen,
  Monitor,
  QrCode,
  Radio,
  Search,
  Shield,
  Trophy,
  UserX,
  Users,
  Wifi,
  X,
} from 'lucide-react'
import { memo, useEffect, useMemo, useState } from 'react'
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
import {
  clampPercentage,
  formatDuration,
  formatTimeOnly,
} from '../utils/reportExport'
import { CopyableLinkRow } from './CopyableLinkRow'
import { HostInteractionPanel } from './HostInteractionPanel'

const getFpsLabel = (fps: number): string => {
  if (fps <= 15) return `Econômica • ${fps} FPS`
  if (fps >= 60) return `Mais Fluida • ${fps} FPS`
  return `Equilibrada • ${fps} FPS`
}

const getAttentionColor = (rate: number, hasConnected: boolean): string => {
  if (!hasConnected) return 'var(--vs-primary)'
  if (rate >= 75) return 'var(--vs-live)'
  if (rate >= 40) return 'var(--vs-hand)'
  return 'var(--vs-danger)'
}

const getLiveWatchPercentage = (
  viewer: ViewerPresence,
  streamStartedAt?: number | null
): number => {
  if (typeof viewer.watchPercentage === 'number' && Number.isFinite(viewer.watchPercentage)) {
    return clampPercentage(viewer.watchPercentage)
  }
  if (typeof viewer.totalFocusTimeMs === 'number' && streamStartedAt) {
    const elapsed = Math.max(1, Date.now() - streamStartedAt)
    return clampPercentage((viewer.totalFocusTimeMs / elapsed) * 100)
  }
  return 0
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
  onSetRoomLocked: (locked: boolean) => void
  onKickViewer: (enrollment: string) => void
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
  onSetRoomLocked,
  onKickViewer,
}: StreamingPanelProps) => {
  const [isAudienceModalOpen, setIsAudienceModalOpen] = useState(false)
  const [isAdminQrModalOpen, setIsAdminQrModalOpen] = useState(false)
  const [isStudentQrModalOpen, setIsStudentQrModalOpen] = useState(false)
  const adminCopy = useCopyFeedback()

  const isRoomLocked = Boolean(roomState.roomLocked)
  const attentionRate = useMemo(() => {
    if (typeof roomState.attentionRate === 'number' && Number.isFinite(roomState.attentionRate)) {
      return clampPercentage(roomState.attentionRate)
    }
    if (roomState.connectedCount > 0) {
      return clampPercentage((roomState.activeViewersCount / roomState.connectedCount) * 100)
    }
    return 0
  }, [roomState.attentionRate, roomState.activeViewersCount, roomState.connectedCount])
  const attentionColor = getAttentionColor(attentionRate, roomState.connectedCount > 0)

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

          {isRoomLocked && (
            <div
              className="flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold"
              style={{
                background: 'rgba(242, 139, 130, 0.14)',
                border: '1px solid rgba(242, 139, 130, 0.35)',
                color: 'var(--vs-danger)',
              }}
            >
              <Lock className="w-3.5 h-3.5 shrink-0" />
              <span>Sala Trancada</span>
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
          <MetricCard
            icon={<Activity className="w-4 h-4" />}
            label="Taxa de Atenção"
            value={`${attentionRate}%`}
            color={attentionColor}
            onClick={() => setIsAudienceModalOpen(true)}
          />

          <button
            type="button"
            onClick={() => setIsAudienceModalOpen(true)}
            className="rounded-2xl p-3.5 flex items-center gap-3 text-left transition-m3 cursor-pointer hover:brightness-110 active:scale-[0.98] col-span-2 md:col-span-1"
            style={{
              background: 'rgba(168, 199, 250, 0.14)',
              border: '1px solid rgba(168, 199, 250, 0.35)',
              color: 'var(--vs-primary)',
            }}
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: 'rgba(168, 199, 250, 0.18)',
                color: 'var(--vs-primary)',
              }}
            >
              <Trophy className="w-4 h-4" />
            </div>
            <div className="min-w-0">
              <span className="block text-xs font-semibold text-[#e3e3e3]">Ranking &amp; Métricas</span>
              <span className="block text-[11px] truncate" style={{ color: 'var(--vs-primary)' }}>
                {(roomState.totalUniqueCount ?? roomState.viewers.length)} aluno(s) na aula
              </span>
            </div>
          </button>

          <button
            type="button"
            onClick={() => onSetRoomLocked(!isRoomLocked)}
            title={
              isRoomLocked
                ? 'Sala trancada: clique para permitir novas entradas'
                : 'Trancar sala para bloquear novas entradas'
            }
            className="rounded-2xl p-3.5 flex items-center gap-3 text-left transition-m3 cursor-pointer hover:brightness-110 active:scale-[0.98] col-span-2 md:col-span-1"
            style={
              isRoomLocked
                ? {
                    background: 'rgba(242, 139, 130, 0.14)',
                    border: '1px solid rgba(242, 139, 130, 0.35)',
                    color: 'var(--vs-danger)',
                  }
                : {
                    background: 'var(--vs-surface-container-low)',
                    border: '1px solid rgba(255, 255, 255, 0.1)',
                    color: 'var(--vs-text-primary)',
                  }
            }
          >
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                background: isRoomLocked
                  ? 'rgba(242, 139, 130, 0.18)'
                  : 'rgba(255, 255, 255, 0.06)',
                color: isRoomLocked ? 'var(--vs-danger)' : 'var(--vs-text-secondary)',
              }}
            >
              {isRoomLocked ? <Lock className="w-4 h-4" /> : <LockOpen className="w-4 h-4" />}
            </div>
            <div className="min-w-0">
              <span
                className="block text-xs font-semibold truncate"
                style={{ color: isRoomLocked ? 'var(--vs-danger)' : '#e3e3e3' }}
              >
                {isRoomLocked ? 'Sala Trancada' : 'Trancar Sala'}
              </span>
              <span
                className="block text-[11px] truncate"
                style={{
                  color: isRoomLocked ? 'rgba(242, 139, 130, 0.85)' : 'var(--vs-text-secondary)',
                }}
              >
                {isRoomLocked ? 'Entradas bloqueadas' : 'Entradas abertas'}
              </span>
            </div>
          </button>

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
          attentionRate={attentionRate}
          streamStartedAt={roomState.streamStartedAt}
          roomLocked={isRoomLocked}
          viewers={roomState.viewers}
          onSetRoomLocked={onSetRoomLocked}
          onKickViewer={onKickViewer}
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
  value: number | string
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

type AudienceSortMode = 'ranking' | 'away-first'

const getRankBadgeStyle = (rank: number) => {
  if (rank === 1) {
    return {
      background: 'rgba(249, 171, 0, 0.2)',
      border: '1px solid rgba(249, 171, 0, 0.4)',
      color: 'var(--vs-hand)',
    }
  }
  if (rank === 2) {
    return {
      background: 'rgba(168, 199, 250, 0.18)',
      border: '1px solid rgba(168, 199, 250, 0.35)',
      color: 'var(--vs-primary)',
    }
  }
  if (rank === 3) {
    return {
      background: 'rgba(70, 211, 120, 0.16)',
      border: '1px solid rgba(70, 211, 120, 0.32)',
      color: 'var(--vs-live)',
    }
  }
  return {
    background: 'rgba(255, 255, 255, 0.06)',
    border: '1px solid rgba(255, 255, 255, 0.1)',
    color: 'var(--vs-text-secondary)',
  }
}

// Linha individual de viewer — memo evita re-render quando outros viewers mudam
const ViewerRow = memo(
  ({
    viewer,
    rank,
    watchPct,
    onKickViewer,
  }: {
    viewer: ViewerPresence
    rank: number
    watchPct: number
    onKickViewer: (enrollment: string) => void
  }) => {
    const isOffline = viewer.isOnline === false
    const isViewing = !isOffline && viewer.isViewing

    const statusBadge = isOffline
      ? {
          label: 'Desconectado',
          background: 'rgba(242, 139, 130, 0.12)',
          border: '1px solid rgba(242, 139, 130, 0.28)',
          color: 'var(--vs-danger)',
          icon: <EyeOff className="w-3.5 h-3.5" />,
        }
      : isViewing
        ? {
            label: 'Assistindo',
            background: 'rgba(70, 211, 120, 0.14)',
            border: '1px solid rgba(70, 211, 120, 0.3)',
            color: 'var(--vs-live)',
            icon: <Eye className="w-3.5 h-3.5" />,
          }
        : {
            label: 'Fora da tela',
            background: 'rgba(249, 171, 0, 0.14)',
            border: '1px solid rgba(249, 171, 0, 0.3)',
            color: 'var(--vs-hand)',
            icon: <EyeOff className="w-3.5 h-3.5" />,
          }

    const barColor =
      watchPct >= 75
        ? 'var(--vs-live)'
        : watchPct >= 40
          ? 'var(--vs-hand)'
          : 'var(--vs-danger)'

    return (
      <div
        className="rounded-2xl px-4 py-3 space-y-2.5"
        style={{
          background: 'var(--vs-surface-container)',
          border: '1px solid rgba(255, 255, 255, 0.08)',
        }}
      >
        {/* Linha 1: Posição, Identidade, Status e Ação Remover */}
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2.5 min-w-0 flex-1">
            <span
              className="px-2 py-0.5 rounded-lg text-xs font-bold font-mono shrink-0"
              style={getRankBadgeStyle(rank)}
            >
              #{rank}
            </span>

            <div className="min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap">
                <span className="text-sm font-semibold text-[#e3e3e3] truncate">
                  {viewer.name}
                </span>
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
              <div className="text-[11px] font-mono" style={{ color: 'var(--vs-text-secondary)' }}>
                {viewer.enrollment}
                {viewer.isAuthorized === false && ' • Não autenticado'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div
              className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium"
              style={{
                background: statusBadge.background,
                border: statusBadge.border,
                color: statusBadge.color,
              }}
            >
              {statusBadge.icon}
              <span>{statusBadge.label}</span>
            </div>

            <button
              type="button"
              onClick={() => onKickViewer(viewer.enrollment)}
              title={`Remover ${viewer.name} da sala`}
              aria-label={`Remover ${viewer.name}`}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold transition-m3 cursor-pointer hover:brightness-110 active:scale-95"
              style={{
                background: 'rgba(242, 139, 130, 0.14)',
                border: '1px solid rgba(242, 139, 130, 0.3)',
                color: 'var(--vs-danger)',
              }}
            >
              <UserX className="w-3 h-3" />
              <span>Remover</span>
            </button>
          </div>
        </div>

        {/* Linha 2: Barra de tempo assistido + tempo focado */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span style={{ color: 'var(--vs-text-secondary)' }}>
              Tempo focado:{' '}
              <strong className="font-mono text-[#e3e3e3]">
                {formatDuration(viewer.totalFocusTimeMs ?? 0)}
              </strong>
            </span>
            <span className="font-mono font-semibold" style={{ color: barColor }}>
              {watchPct}% assistido
            </span>
          </div>
          <div
            className="h-1.5 w-full rounded-full overflow-hidden"
            style={{ background: 'rgba(255, 255, 255, 0.08)' }}
          >
            <div
              className="h-full rounded-full transition-all duration-300"
              style={{
                width: `${watchPct}%`,
                background: barColor,
              }}
            />
          </div>
        </div>

        {/* Linha 3: Métricas detalhadas */}
        <div
          className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1 text-[11px]"
          style={{
            color: 'var(--vs-text-secondary)',
            borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          }}
        >
          <span>
            1ª entrada:{' '}
            <strong className="font-mono text-[#e3e3e3]">
              {formatTimeOnly(viewer.firstJoinedAt)}
            </strong>
          </span>
          <span>
            Saídas da tela:{' '}
            <strong className="font-mono text-[#e3e3e3]">
              {viewer.focusLossCount ?? 0}
            </strong>
            {(viewer.awayTimeMs ?? 0) > 0 && (
              <span className="font-mono"> ({formatDuration(viewer.awayTimeMs)} ausente)</span>
            )}
          </span>
          <span>
            Reconexões:{' '}
            <strong className="font-mono text-[#e3e3e3]">
              {viewer.reconnectCount ?? 0}
            </strong>
          </span>
          <span>
            Interações:{' '}
            <strong className="font-mono text-[#e3e3e3]">
              {viewer.interactionsCount ?? 0}
            </strong>
          </span>
        </div>
      </div>
    )
  }
)

// AudienceModal — memo evita re-render quando props não mudaram
const AudienceModal = memo(
  ({
    connectedCount,
    activeViewersCount,
    totalUniqueCount,
    attentionRate,
    streamStartedAt,
    roomLocked,
    viewers,
    onSetRoomLocked,
    onKickViewer,
    onClose,
  }: {
    connectedCount: number
    activeViewersCount: number
    totalUniqueCount?: number
    attentionRate: number
    streamStartedAt?: number | null
    roomLocked: boolean
    viewers: RoomState['viewers']
    onSetRoomLocked: (locked: boolean) => void
    onKickViewer: (enrollment: string) => void
    onClose: () => void
  }) => {
    const [searchQuery, setSearchQuery] = useState('')
    const [sortMode, setSortMode] = useState<AudienceSortMode>('ranking')

    useEffect(() => {
      const onKeyDown = (e: KeyboardEvent) => {
        if (e.key === 'Escape') onClose()
      }
      window.addEventListener('keydown', onKeyDown)
      return () => window.removeEventListener('keydown', onKeyDown)
    }, [onClose])

    // Calcula ranking global (#1, #2...) antes de filtrar/reordenar
    const rankedViewers = useMemo(() => {
      const sorted = [...viewers].sort((a, b) => {
        const timeA = a.totalFocusTimeMs ?? 0
        const timeB = b.totalFocusTimeMs ?? 0
        if (timeB !== timeA) return timeB - timeA

        const pctA = getLiveWatchPercentage(a, streamStartedAt)
        const pctB = getLiveWatchPercentage(b, streamStartedAt)
        if (pctB !== pctA) return pctB - pctA

        return a.name.localeCompare(b.name, 'pt-BR')
      })

      return sorted.map((viewer, index) => ({
        viewer,
        rank: index + 1,
        watchPct: getLiveWatchPercentage(viewer, streamStartedAt),
      }))
    }, [viewers, streamStartedAt])

    const visibleViewers = useMemo(() => {
      const query = searchQuery.trim().toLowerCase()
      const filtered = query
        ? rankedViewers.filter(
            ({ viewer }) =>
              viewer.name.toLowerCase().includes(query) ||
              viewer.enrollment.toLowerCase().includes(query)
          )
        : rankedViewers

      if (sortMode === 'ranking') return filtered

      const getPriority = (viewer: ViewerPresence) => {
        if (viewer.isOnline !== false && !viewer.isViewing) return 0
        if (viewer.isOnline === false) return 1
        return 2
      }

      return [...filtered].sort((a, b) => {
        const prioDiff = getPriority(a.viewer) - getPriority(b.viewer)
        if (prioDiff !== 0) return prioDiff

        const lossDiff = (b.viewer.focusLossCount ?? 0) - (a.viewer.focusLossCount ?? 0)
        if (lossDiff !== 0) return lossDiff

        return a.rank - b.rank
      })
    }, [rankedViewers, searchQuery, sortMode])

    return (
      <div className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
        <div className="glass-panel w-full max-w-4xl max-h-[85vh] rounded-3xl overflow-hidden border border-white/10 shadow-2xl flex flex-col animate-scale-in">
          {/* Cabeçalho */}
          <div
            className="flex items-center justify-between px-6 py-4 shrink-0"
            style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}
          >
            <div className="flex items-center gap-2.5 min-w-0">
              <div
                className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0"
                style={{
                  background: 'rgba(168, 199, 250, 0.14)',
                  color: 'var(--vs-primary)',
                }}
              >
                <Users className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-[#e3e3e3] truncate">
                  Ranking &amp; Métricas da Audiência
                </h3>
                <p className="text-[11px] truncate" style={{ color: 'var(--vs-text-secondary)' }}>
                  Acompanhamento de atenção, presença e moderação ao vivo
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onSetRoomLocked(!roomLocked)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-m3 cursor-pointer hover:brightness-110 active:scale-95"
                style={
                  roomLocked
                    ? {
                        background: 'rgba(242, 139, 130, 0.16)',
                        border: '1px solid rgba(242, 139, 130, 0.35)',
                        color: 'var(--vs-danger)',
                      }
                    : {
                        background: 'var(--vs-surface-container)',
                        border: '1px solid rgba(255, 255, 255, 0.1)',
                        color: 'var(--vs-text-primary)',
                      }
                }
              >
                {roomLocked ? <Lock className="w-3.5 h-3.5" /> : <LockOpen className="w-3.5 h-3.5" />}
                <span>{roomLocked ? 'Sala Trancada' : 'Trancar Sala'}</span>
              </button>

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
          </div>

          {/* Resumo + Busca + Ordenação */}
          <div
            className="px-6 py-3 space-y-3 shrink-0"
            style={{ borderBottom: '1px solid rgba(255, 255, 255, 0.08)' }}
          >
            <div className="flex flex-wrap items-center gap-2 text-xs">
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
              <span
                className="px-3 py-1 rounded-full font-medium"
                style={{
                  background: 'var(--vs-surface-container)',
                  color: 'var(--vs-text-secondary)',
                }}
              >
                Únicos:{' '}
                <strong className="text-[#e3e3e3] font-mono">
                  {totalUniqueCount ?? viewers.length}
                </strong>
              </span>
              <span
                className="px-3 py-1 rounded-full font-medium"
                style={{
                  background: 'rgba(168, 199, 250, 0.12)',
                  color: getAttentionColor(attentionRate, connectedCount > 0),
                }}
              >
                Atenção: <strong className="font-mono">{attentionRate}%</strong>
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              {/* Busca por nome ou matrícula */}
              <div className="relative flex-1 min-w-0">
                <Search
                  className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                  style={{ color: 'var(--vs-text-secondary)' }}
                />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nome ou matrícula..."
                  aria-label="Buscar aluno por nome ou matrícula"
                  className="vs-input pl-8 pr-8 py-1.5 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpar busca"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-white/10 cursor-pointer"
                    style={{ color: 'var(--vs-text-secondary)' }}
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              {/* Toggle de ordenação */}
              <div
                className="flex items-center p-1 rounded-full shrink-0"
                style={{
                  background: 'var(--vs-surface-container)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                }}
              >
                <button
                  type="button"
                  onClick={() => setSortMode('ranking')}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold transition-m3 cursor-pointer"
                  style={
                    sortMode === 'ranking'
                      ? {
                          background: 'var(--vs-primary)',
                          color: 'var(--vs-on-primary)',
                        }
                      : {
                          color: 'var(--vs-text-secondary)',
                        }
                  }
                >
                  Ranking (Mais assistiu → Menos assistiu)
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode('away-first')}
                  className="px-3 py-1 rounded-full text-[11px] font-semibold transition-m3 cursor-pointer"
                  style={
                    sortMode === 'away-first'
                      ? {
                          background: 'rgba(249, 171, 0, 0.22)',
                          color: 'var(--vs-hand)',
                        }
                      : {
                          color: 'var(--vs-text-secondary)',
                        }
                  }
                >
                  Fora da tela primeiro
                </button>
              </div>
            </div>
          </div>

          {/* Lista de alunos */}
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-2.5">
            {visibleViewers.length === 0 ? (
              <div
                className="rounded-2xl px-4 py-8 text-center text-xs"
                style={{
                  background: 'var(--vs-surface-container)',
                  border: '1px solid rgba(255, 255, 255, 0.08)',
                  color: 'var(--vs-text-secondary)',
                }}
              >
                {viewers.length === 0
                  ? 'Nenhum aluno registrado na aula até o momento.'
                  : 'Nenhum aluno encontrado para o filtro informado.'}
              </div>
            ) : (
              visibleViewers.map(({ viewer, rank, watchPct }) => (
                <ViewerRow
                  key={viewer.socketId ?? viewer.enrollment}
                  viewer={viewer}
                  rank={rank}
                  watchPct={watchPct}
                  onKickViewer={onKickViewer}
                />
              ))
            )}
          </div>
        </div>
      </div>
    )
  }
)
