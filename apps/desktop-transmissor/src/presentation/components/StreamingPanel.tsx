import {
  Activity,
  AppWindow,
  Eye,
  EyeOff,
  Hand,
  Lock,
  LockOpen,
  Monitor,
  MonitorOff,
  Play,
  Radio,
  RotateCw,
  Search,
  Square,
  Trophy,
  UserX,
  Users,
  X,
} from 'lucide-react'
import { memo, useEffect, useMemo, useState } from 'react'
import type { RefObject } from 'react'
import type { DesktopSource } from '../../domain/models/DesktopSource'
import type { RoomState, ViewerPresence } from '../../domain/models/RoomState'
import type { RoomMode } from '../../domain/models/StreamConfig'
import type { ScreenAccessStatus } from '../../infrastructure/types/window'
import {
  clampPercentage,
  formatDuration,
  formatTimeOnly,
} from '../utils/reportExport'
import { SourceSelectionGrid } from './SourceSelectionGrid'

const getFpsLabel = (fps: number): string => {
  if (fps <= 15) return `Econômica • ${fps} FPS`
  if (fps >= 60) return `Mais Fluida • ${fps} FPS`
  return `Equilibrada • ${fps} FPS`
}

export const getAttentionColor = (rate: number, hasConnected: boolean): string => {
  if (!hasConnected) return 'var(--m3-primary)'
  if (rate >= 75) return 'var(--m3-tertiary)'
  if (rate >= 40) return 'var(--m3-warning)'
  return 'var(--m3-error)'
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
  isStreaming: boolean
  isStarting: boolean
  fps: number
  roomMode: RoomMode
  password: string
  roomLocked: boolean
  hideWindowOnFullscreen: boolean
  sources: DesktopSource[]
  selectedSource: string | null
  screenAccess: ScreenAccessStatus
  videoRef: RefObject<HTMLVideoElement | null>
  onSelectSource: (sourceId: string) => void
  onRefreshSources: () => void
  onRequestScreenAccess: (openSettings: boolean) => void
  onRestartApp: () => void
  onStartStream: () => void
  onStopStream: () => void
}

export const StreamingPanel = ({
  isStreaming,
  isStarting,
  fps,
  roomMode,
  password,
  roomLocked,
  hideWindowOnFullscreen,
  sources,
  selectedSource,
  screenAccess,
  videoRef,
  onSelectSource,
  onRefreshSources,
  onRequestScreenAccess,
  onRestartApp,
  onStartStream,
  onStopStream,
}: StreamingPanelProps) => {
  const [isRefreshingQuick, setIsRefreshingQuick] = useState(false)
  const isFullscreenSource = Boolean(selectedSource?.startsWith('screen:'))

  const handleQuickRefresh = async () => {
    if (isRefreshingQuick) return
    setIsRefreshingQuick(true)
    try {
      await Promise.resolve(onRefreshSources())
    } finally {
      window.setTimeout(() => setIsRefreshingQuick(false), 350)
    }
  }

  return (
    <section
      aria-label="Transmissão de Vídeo"
      className="bg-m3-surface border border-m3-outline-variant/45 rounded-3xl p-5 space-y-4 animate-fade-up transition-m3"
    >
      {/* Topo do card com status e botão Iniciar / Encerrar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-m3-outline-variant/40">
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
              isStreaming
                ? 'bg-m3-tertiary-container text-m3-on-tertiary-container'
                : 'bg-m3-container border border-m3-outline-variant/45 text-m3-on-surface-variant'
            }`}
          >
            <Radio className={`w-5 h-5 ${isStreaming ? 'animate-pulse' : ''}`} />
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-sm font-bold text-m3-on-surface uppercase tracking-wider">
                Transmissão de Vídeo
              </h2>

              {isStreaming ? (
                <span className="px-2.5 py-0.5 rounded-full bg-m3-tertiary-container text-m3-on-tertiary-container text-[10px] font-bold flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-m3-tertiary animate-pulse" />
                  AO VIVO
                </span>
              ) : (
                <span className="px-2.5 py-0.5 rounded-full bg-m3-container-high text-m3-on-surface-variant text-[10px] font-semibold">
                  PRONTO
                </span>
              )}

              {roomLocked && (
                <span className="px-2.5 py-0.5 rounded-full bg-m3-error-container text-m3-on-error-container text-[10px] font-semibold inline-flex items-center gap-1">
                  <Lock className="w-3 h-3" />
                  Sala Trancada
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-[11px] text-m3-on-surface-variant font-mono mt-1">
              <span>{getFpsLabel(fps)}</span>
              <span>•</span>
              <span>{roomMode === 'institutional' ? 'Modo Institucional' : 'Modo Padrão'}</span>
              {roomMode === 'normal' && password && (
                <>
                  <span>•</span>
                  <span className="inline-flex items-center gap-1 text-m3-primary">
                    <Lock className="w-3 h-3" />
                    Com senha
                  </span>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isStreaming ? (
            <button
              type="button"
              onClick={onStopStream}
              className="py-2.5 px-5 rounded-full font-semibold text-xs flex items-center gap-2 bg-m3-danger text-m3-on-danger m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
            >
              <Square className="w-3.5 h-3.5 fill-current" />
              <span>Encerrar Transmissão</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={onStartStream}
              disabled={!selectedSource || isStarting}
              className="py-2.5 px-5 rounded-full font-semibold text-xs flex items-center gap-2 bg-m3-primary text-m3-on-primary m3-state-layer m3-shape-morph cursor-pointer active:scale-95 disabled:opacity-45 disabled:cursor-not-allowed"
            >
              {isStarting ? (
                <>
                  <span
                    className="w-3.5 h-3.5 rounded-full border-2 animate-spin"
                    style={{
                      borderColor: 'color-mix(in srgb, var(--m3-on-primary) 28%, transparent)',
                      borderTopColor: 'var(--m3-on-primary)',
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
          )}
        </div>
      </div>

      {/* Corpo: Seleção de telas/janelas offline OU preview ao vivo + troca rápida */}
      {isStreaming ? (
        <div className="space-y-4">
          {/* Preview da transmissão (palco escuro em ambos os temas) */}
          <div className="relative rounded-2xl overflow-hidden border border-m3-outline-variant/40 bg-m3-stage aspect-video">
            <video
              ref={videoRef}
              className="w-full h-full object-contain"
              muted
              autoPlay
              playsInline
            />
            <div className="absolute top-3 left-3 flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-semibold bg-black/75 border border-white/15 text-[#E3E3E3]">
              <span className="w-1.5 h-1.5 rounded-full bg-[#6DD58C] animate-pulse" />
              <span>Transmitindo</span>
            </div>
          </div>

          {/* Bandeja de troca rápida de fonte */}
          <div className="bg-m3-container rounded-2xl p-3.5 border border-m3-outline-variant/40">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div className="flex items-center gap-2">
                <Monitor className="w-4 h-4 text-m3-primary" />
                <span className="text-xs font-semibold text-m3-on-surface">
                  Troca Rápida de Fonte
                </span>
              </div>

              <button
                type="button"
                onClick={() => void handleQuickRefresh()}
                disabled={isRefreshingQuick}
                className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-medium bg-m3-container-high hover:bg-m3-container-highest border border-m3-outline-variant/45 text-m3-primary m3-state-layer transition-m3 cursor-pointer"
              >
                <RotateCw className={`w-3 h-3 ${isRefreshingQuick ? 'animate-spin' : ''}`} />
                <span>Atualizar</span>
              </button>
            </div>

            <div className="flex gap-3 overflow-x-auto pb-1">
              {sources.map((source) => {
                const isActive = selectedSource === source.id
                const isScreen = source.id.startsWith('screen:')
                return (
                  <button
                    key={source.id}
                    type="button"
                    onClick={() => onSelectSource(source.id)}
                    className={`shrink-0 w-36 rounded-2xl overflow-hidden text-left m3-shape-morph cursor-pointer active:scale-95 border ${
                      isActive
                        ? 'bg-m3-surface border-m3-primary opacity-100'
                        : 'bg-m3-surface border-m3-outline-variant/45 opacity-85 hover:opacity-100 hover:bg-m3-container-high'
                    }`}
                  >
                    <div className="relative h-16 bg-m3-stage">
                      <img
                        src={source.thumbnail}
                        alt={source.name}
                        className="w-full h-full object-cover"
                      />
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-black/75 border border-white/15 text-[9px] font-semibold text-[#E3E3E3]">
                        {isScreen ? 'Tela' : 'Janela'}
                      </span>
                    </div>
                    <div
                      className={`px-2.5 py-1.5 text-[11px] font-medium truncate border-t border-m3-outline-variant/35 flex items-center gap-1.5 ${
                        isActive
                          ? 'bg-m3-secondary-container text-m3-on-secondary-container font-semibold'
                          : 'text-m3-on-surface-variant'
                      }`}
                    >
                      {isScreen ? (
                        <Monitor className="w-3 h-3 shrink-0" />
                      ) : (
                        <AppWindow className="w-3 h-3 shrink-0" />
                      )}
                      <span className="truncate">{source.name}</span>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </div>
      ) : (
        <div className="space-y-3">
          {hideWindowOnFullscreen && isFullscreenSource && (
            <div className="px-3.5 py-2 rounded-2xl bg-m3-container border border-m3-outline-variant/40 flex items-center gap-2 text-[11px] text-m3-on-surface-variant">
              <MonitorOff className="w-3.5 h-3.5 text-m3-primary shrink-0" />
              <span>
                Tela inteira selecionada: ao iniciar, a janela do ViewSync será ocultada da captura e minimizada automaticamente.
              </span>
            </div>
          )}

          <SourceSelectionGrid
            sources={sources}
            selectedSource={selectedSource}
            onSelectSource={onSelectSource}
            onRefreshSources={onRefreshSources}
            screenAccess={screenAccess}
            onRequestScreenAccess={onRequestScreenAccess}
            onRestartApp={onRestartApp}
          />
        </div>
      )}
    </section>
  )
}

interface LiveMetricsSummaryProps {
  roomState: RoomState
  onOpenAudienceModal: () => void
  onSetRoomLocked: (locked: boolean) => void
}

export const LiveMetricsSummary = ({
  roomState,
  onOpenAudienceModal,
  onSetRoomLocked,
}: LiveMetricsSummaryProps) => {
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
  const totalUnique = roomState.totalUniqueCount ?? roomState.viewers.length

  return (
    <section
      aria-label="Indicadores ao vivo da sala"
      className="bg-m3-surface border border-m3-outline-variant/45 rounded-3xl p-4 space-y-3 transition-m3"
    >
      <div className="grid grid-cols-3 gap-2.5">
        <MetricCard
          icon={<Radio className="w-3.5 h-3.5" />}
          label="Na rede"
          value={roomState.connectedCount}
          color="var(--m3-primary)"
          onClick={onOpenAudienceModal}
        />
        <MetricCard
          icon={<Eye className="w-3.5 h-3.5" />}
          label="Assistindo"
          value={roomState.activeViewersCount}
          color="var(--m3-tertiary)"
          onClick={onOpenAudienceModal}
        />
        <MetricCard
          icon={<Activity className="w-3.5 h-3.5" />}
          label="Atenção"
          value={`${attentionRate}%`}
          color={attentionColor}
          onClick={onOpenAudienceModal}
        />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        <button
          type="button"
          onClick={onOpenAudienceModal}
          className="rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 text-left bg-m3-container hover:bg-m3-container-high border border-m3-outline-variant/40 m3-state-layer m3-shape-morph cursor-pointer active:scale-[0.98]"
        >
          <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-m3-secondary-container text-m3-on-secondary-container">
            <Trophy className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <span className="block text-xs font-semibold text-m3-on-surface truncate">
              Ranking &amp; Métricas
            </span>
            <span className="block text-[11px] font-mono text-m3-primary truncate">
              {totalUnique} participante(s) na sessão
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
          className={`rounded-2xl px-3.5 py-2.5 flex items-center gap-2.5 text-left border m3-state-layer m3-shape-morph cursor-pointer active:scale-[0.98] ${
            isRoomLocked
              ? 'bg-m3-error-container border-transparent text-m3-on-error-container'
              : 'bg-m3-container hover:bg-m3-container-high border-m3-outline-variant/40 text-m3-on-surface'
          }`}
        >
          <div
            className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
              isRoomLocked
                ? 'bg-m3-danger text-m3-on-danger'
                : 'bg-m3-container-high text-m3-on-surface-variant'
            }`}
          >
            {isRoomLocked ? <Lock className="w-4 h-4" /> : <LockOpen className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <span
              className={`block text-xs font-semibold truncate ${
                isRoomLocked ? 'text-m3-on-error-container' : 'text-m3-on-surface'
              }`}
            >
              {isRoomLocked ? 'Sala Trancada' : 'Trancar Sala'}
            </span>
            <span
              className={`block text-[11px] truncate ${
                isRoomLocked ? 'text-m3-on-error-container/85' : 'text-m3-on-surface-variant'
              }`}
            >
              {isRoomLocked ? 'Entradas bloqueadas' : 'Entradas abertas'}
            </span>
          </div>
        </button>
      </div>
    </section>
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
    className="bg-m3-container hover:bg-m3-container-high border border-m3-outline-variant/40 rounded-2xl p-3 flex flex-col gap-1 text-left m3-state-layer m3-shape-morph cursor-pointer active:scale-[0.98]"
  >
    <div className="flex items-center gap-1.5 text-[11px] font-medium text-m3-on-surface-variant">
      <span style={{ color }}>{icon}</span>
      <span className="truncate">{label}</span>
    </div>
    <div className="text-xl font-bold leading-none font-mono" style={{ color }}>
      {value}
    </div>
  </button>
)

type AudienceSortMode = 'ranking' | 'away-first'

const getRankBadgeStyle = (rank: number) => {
  if (rank === 1) {
    return {
      background: 'var(--m3-warning-container)',
      color: 'var(--m3-on-warning-container)',
    }
  }
  if (rank === 2) {
    return {
      background: 'var(--m3-secondary-container)',
      color: 'var(--m3-on-secondary-container)',
    }
  }
  if (rank === 3) {
    return {
      background: 'var(--m3-tertiary-container)',
      color: 'var(--m3-on-tertiary-container)',
    }
  }
  return {
    background: 'var(--m3-surface-container-high)',
    color: 'var(--m3-on-surface-variant)',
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
          iconColor: 'var(--m3-error)',
          icon: <EyeOff className="w-3.5 h-3.5" />,
        }
      : isViewing
        ? {
            label: 'Assistindo',
            iconColor: 'var(--m3-tertiary)',
            icon: <Eye className="w-3.5 h-3.5" />,
          }
        : {
            label: 'Fora da tela',
            iconColor: 'var(--m3-warning)',
            icon: <EyeOff className="w-3.5 h-3.5" />,
          }

    const barColor =
      watchPct >= 75
        ? 'var(--m3-tertiary)'
        : watchPct >= 40
          ? 'var(--m3-warning)'
          : 'var(--m3-error)'

    return (
      <div className="rounded-2xl px-4 py-3 space-y-2.5 bg-m3-container border border-m3-outline-variant/40">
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
                <span className="text-sm font-semibold text-m3-on-surface truncate">
                  {viewer.name}
                </span>
                {viewer.handRaisedAt != null && (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold shrink-0 bg-m3-warning-container text-m3-on-warning-container">
                    <Hand className="w-3 h-3" />
                    Mão levantada
                  </span>
                )}
              </div>
              <div className="text-[11px] font-mono text-m3-on-surface-variant">
                {viewer.enrollment}
                {viewer.isAuthorized === false && ' • Não autenticado'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-medium bg-m3-container-high text-m3-on-surface">
              <span style={{ color: statusBadge.iconColor }}>{statusBadge.icon}</span>
              <span>{statusBadge.label}</span>
            </div>

            <button
              type="button"
              onClick={() => onKickViewer(viewer.enrollment)}
              title={`Remover ${viewer.name} da sala`}
              aria-label={`Remover ${viewer.name}`}
              className="flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-m3-error-container text-m3-on-error-container m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
            >
              <UserX className="w-3 h-3" />
              <span>Remover</span>
            </button>
          </div>
        </div>

        {/* Linha 2: Barra de tempo assistido + tempo focado */}
        <div className="space-y-1">
          <div className="flex items-center justify-between text-[11px]">
            <span className="text-m3-on-surface-variant">
              Tempo focado:{' '}
              <strong className="font-mono text-m3-on-surface">
                {formatDuration(viewer.totalFocusTimeMs ?? 0)}
              </strong>
            </span>
            <span className="font-mono font-semibold" style={{ color: barColor }}>
              {watchPct}% assistido
            </span>
          </div>
          <div className="h-1.5 w-full rounded-full overflow-hidden bg-m3-container-highest">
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
        <div className="flex flex-wrap items-center gap-x-4 gap-y-1 pt-1.5 text-[11px] text-m3-on-surface-variant border-t border-m3-outline-variant/35">
          <span>
            1ª entrada:{' '}
            <strong className="font-mono text-m3-on-surface">
              {formatTimeOnly(viewer.firstJoinedAt)}
            </strong>
          </span>
          <span>
            Saídas da tela:{' '}
            <strong className="font-mono text-m3-on-surface">
              {viewer.focusLossCount ?? 0}
            </strong>
            {(viewer.awayTimeMs ?? 0) > 0 && (
              <span className="font-mono"> ({formatDuration(viewer.awayTimeMs)} ausente)</span>
            )}
          </span>
          <span>
            Reconexões:{' '}
            <strong className="font-mono text-m3-on-surface">
              {viewer.reconnectCount ?? 0}
            </strong>
          </span>
          <span>
            Interações:{' '}
            <strong className="font-mono text-m3-on-surface">
              {viewer.interactionsCount ?? 0}
            </strong>
          </span>
        </div>
      </div>
    )
  }
)

export const AudienceModal = memo(
  ({
    roomState,
    onSetRoomLocked,
    onKickViewer,
    onClose,
  }: {
    roomState: RoomState
    onSetRoomLocked: (locked: boolean) => void
    onKickViewer: (enrollment: string) => void
    onClose: () => void
  }) => {
    const [searchQuery, setSearchQuery] = useState('')
    const [sortMode, setSortMode] = useState<AudienceSortMode>('ranking')

    const { connectedCount, activeViewersCount, totalUniqueCount, streamStartedAt, viewers } =
      roomState
    const roomLocked = Boolean(roomState.roomLocked)

    const attentionRate = useMemo(() => {
      if (typeof roomState.attentionRate === 'number' && Number.isFinite(roomState.attentionRate)) {
        return clampPercentage(roomState.attentionRate)
      }
      if (connectedCount > 0) {
        return clampPercentage((activeViewersCount / connectedCount) * 100)
      }
      return 0
    }, [roomState.attentionRate, activeViewersCount, connectedCount])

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
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Ranking e Métricas da Audiência"
        className="fixed inset-0 z-[70] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
      >
        <div className="bg-m3-surface w-full max-w-4xl max-h-[85vh] rounded-3xl overflow-hidden border border-m3-outline-variant/50 shadow-2xl flex flex-col animate-scale-in">
          {/* Cabeçalho */}
          <div className="flex items-center justify-between px-6 py-4 shrink-0 border-b border-m3-outline-variant/45">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 bg-m3-secondary-container text-m3-on-secondary-container">
                <Users className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-bold text-m3-on-surface truncate">
                  Ranking &amp; Métricas da Audiência
                </h3>
                <p className="text-[11px] text-m3-on-surface-variant truncate">
                  Acompanhamento de atenção, presença e moderação ao vivo
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onSetRoomLocked(!roomLocked)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold m3-state-layer m3-shape-morph cursor-pointer active:scale-95 border ${
                  roomLocked
                    ? 'bg-m3-error-container border-transparent text-m3-on-error-container'
                    : 'bg-m3-container-high hover:bg-m3-container-highest border-m3-outline-variant/45 text-m3-on-surface'
                }`}
              >
                {roomLocked ? <Lock className="w-3.5 h-3.5" /> : <LockOpen className="w-3.5 h-3.5" />}
                <span>{roomLocked ? 'Sala Trancada' : 'Trancar Sala'}</span>
              </button>

              <button
                type="button"
                aria-label="Fechar audiência"
                className="p-1.5 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant hover:text-m3-on-surface transition-colors cursor-pointer"
                onClick={onClose}
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* Resumo + Busca + Ordenação */}
          <div className="px-6 py-3 space-y-3 shrink-0 border-b border-m3-outline-variant/45">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="px-3 py-1 rounded-full font-medium bg-m3-container text-m3-on-surface">
                Conectados: <strong className="text-m3-primary font-mono">{connectedCount}</strong>
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-medium bg-m3-container text-m3-on-surface">
                <span className="w-1.5 h-1.5 rounded-full bg-m3-tertiary" />
                Assistindo: <strong className="font-mono">{activeViewersCount}</strong>
              </span>
              <span className="px-3 py-1 rounded-full font-medium bg-m3-container text-m3-on-surface">
                Únicos:{' '}
                <strong className="text-m3-on-surface font-mono">
                  {totalUniqueCount ?? viewers.length}
                </strong>
              </span>
              <span
                className="px-3 py-1 rounded-full font-medium bg-m3-container"
                style={{ color: getAttentionColor(attentionRate, connectedCount > 0) }}
              >
                Atenção: <strong className="font-mono">{attentionRate}%</strong>
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
              <div className="relative flex-1 min-w-0">
                <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none text-m3-on-surface-variant" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por nome ou matrícula..."
                  aria-label="Buscar participante por nome ou matrícula"
                  className="vs-input pl-8 pr-8 py-1.5 text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Limpar busca"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-0.5 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant cursor-pointer"
                  >
                    <X className="w-3 h-3" />
                  </button>
                )}
              </div>

              <div className="flex items-center p-1 rounded-full shrink-0 bg-m3-container">
                <button
                  type="button"
                  onClick={() => setSortMode('ranking')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold m3-shape-morph cursor-pointer ${
                    sortMode === 'ranking'
                      ? 'bg-m3-secondary-container text-m3-on-secondary-container'
                      : 'text-m3-on-surface-variant hover:text-m3-on-surface'
                  }`}
                >
                  Ranking (Mais assistiu → Menos assistiu)
                </button>
                <button
                  type="button"
                  onClick={() => setSortMode('away-first')}
                  className={`px-3 py-1 rounded-full text-[11px] font-semibold m3-shape-morph cursor-pointer ${
                    sortMode === 'away-first'
                      ? 'bg-m3-secondary-container text-m3-on-secondary-container'
                      : 'text-m3-on-surface-variant hover:text-m3-on-surface'
                  }`}
                >
                  Fora da tela primeiro
                </button>
              </div>
            </div>
          </div>

          {/* Lista de participantes */}
          <div className="flex-1 min-h-0 overflow-y-auto p-5 space-y-2.5">
            {visibleViewers.length === 0 ? (
              <div className="rounded-2xl px-4 py-8 text-center text-xs bg-m3-container border border-m3-outline-variant/40 text-m3-on-surface-variant">
                {viewers.length === 0
                  ? 'Nenhum participante registrado na sessão até o momento.'
                  : 'Nenhum participante encontrado para o filtro informado.'}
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
