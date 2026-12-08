import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Play } from 'lucide-react'

const CONTROLS_INACTIVITY_TIMEOUT_MS = 2500

interface VideoPlayerProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
  containerRef: React.RefObject<HTMLDivElement | null>
  isConnected: boolean
  isStreamActive?: boolean
  viewerCount?: number
  isFullScreen: boolean
  needsForcePlay: boolean
  keepControlsVisible?: boolean
  onControlsVisibilityChange?: (visible: boolean) => void
  onFullScreenChange?: (isFullScreen: boolean) => void
  onNeedsForcePlayChange?: (needsForcePlay: boolean) => void
  onToggleFullScreen: () => void
  onForcePlay: () => void
  children?: React.ReactNode
  drawer?: React.ReactNode
}

export const VideoPlayer = ({
  videoRef,
  containerRef,
  isConnected,
  isStreamActive = true,
  viewerCount = 0,
  isFullScreen,
  needsForcePlay,
  keepControlsVisible = false,
  onControlsVisibilityChange,
  onFullScreenChange,
  onNeedsForcePlayChange,
  onToggleFullScreen,
  onForcePlay,
  children,
  drawer,
}: VideoPlayerProps) => {
  const [showControls, setShowControls] = useState(true)
  const [isBuffering, setIsBuffering] = useState(false)
  const lastTapRef = useRef<number>(0)
  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const clearInactivityTimer = useCallback(() => {
    if (inactivityTimerRef.current !== null) {
      clearTimeout(inactivityTimerRef.current)
      inactivityTimerRef.current = null
    }
  }, [])

  const scheduleControlsHide = useCallback(() => {
    clearInactivityTimer()
    if (keepControlsVisible || needsForcePlay) {
      return
    }
    inactivityTimerRef.current = setTimeout(() => {
      inactivityTimerRef.current = null
      setShowControls(false)
    }, CONTROLS_INACTIVITY_TIMEOUT_MS)
  }, [clearInactivityTimer, keepControlsVisible, needsForcePlay])

  const handleActivity = useCallback(() => {
    setShowControls(true)
    scheduleControlsHide()
  }, [scheduleControlsHide])

  /**
   * Screen WakeLock: impede que a tela do notebook ou celular do participante apague durante a transmissão
   */
  useEffect(() => {
    let wakeLock: WakeLockSentinel | null = null
    let cancelled = false

    const requestWakeLock = async () => {
      try {
        if ('wakeLock' in navigator && document.visibilityState === 'visible') {
          const sentinel = await navigator.wakeLock.request('screen')
          if (cancelled) {
            sentinel.release().catch(() => {})
          } else {
            wakeLock = sentinel
          }
        }
      } catch {
        // WakeLock pode não estar disponível (ex: economia de bateria ou contexto sem HTTPS)
      }
    }

    requestWakeLock()

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        requestWakeLock()
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      cancelled = true
      document.removeEventListener('visibilitychange', handleVisibilityChange)
      if (wakeLock) {
        wakeLock.release().catch(() => {})
      }
    }
  }, [])

  /**
   * Correção iOS/iPhone Safari Fullscreen + proteção contra pausa inesperada:
   * - Em webkitbeginfullscreen: sincroniza estado isFullScreen = true
   * - Em webkitendfullscreen: marca isFullScreen = false e após ~150ms retoma ao vivo no live edge
   * - Em pause: se o stream estiver ativo e aba visível, tenta retomar ou exibe botão limpo de play
   */
  useEffect(() => {
    const video = videoRef.current
    if (!video) return

    let endFullscreenTimer: ReturnType<typeof setTimeout> | null = null
    let pauseRecoveryTimer: ReturnType<typeof setTimeout> | null = null
    let disposed = false

    const jumpToLiveEdge = () => {
      if (!video.buffered.length) return
      try {
        const liveEdge = video.buffered.end(video.buffered.length - 1)
        if (Number.isFinite(liveEdge)) {
          video.currentTime = liveEdge
        }
      } catch {
        // Ignora erro caso o buffer esteja em transição
      }
    }

    const resumeLivePlayback = () => {
      if (disposed || !isStreamActive || !video.srcObject) return
      jumpToLiveEdge()

      const playPromise = video.play()
      if (playPromise && typeof playPromise.then === 'function') {
        playPromise
          .then(() => {
            if (disposed) return
            jumpToLiveEdge()
            onNeedsForcePlayChange?.(false)
          })
          .catch(() => {
            if (!disposed) {
              onNeedsForcePlayChange?.(true)
            }
          })
      }
    }

    const handleWebkitBeginFullscreen = () => {
      if (endFullscreenTimer !== null) {
        clearTimeout(endFullscreenTimer)
        endFullscreenTimer = null
      }
      if (pauseRecoveryTimer !== null) {
        clearTimeout(pauseRecoveryTimer)
        pauseRecoveryTimer = null
      }
      onFullScreenChange?.(true)
    }

    const handleWebkitEndFullscreen = () => {
      onFullScreenChange?.(false)
      if (pauseRecoveryTimer !== null) {
        clearTimeout(pauseRecoveryTimer)
        pauseRecoveryTimer = null
      }
      if (endFullscreenTimer !== null) {
        clearTimeout(endFullscreenTimer)
      }
      endFullscreenTimer = setTimeout(() => {
        endFullscreenTimer = null
        resumeLivePlayback()
      }, 150)
    }

    const handlePause = () => {
      if (disposed || !isStreamActive || document.hidden || !video.srcObject) return
      if (endFullscreenTimer !== null) return

      if (pauseRecoveryTimer !== null) {
        clearTimeout(pauseRecoveryTimer)
      }
      pauseRecoveryTimer = setTimeout(() => {
        pauseRecoveryTimer = null
        if (disposed || !isStreamActive || document.hidden || !video.srcObject || !video.paused) {
          return
        }
        resumeLivePlayback()
      }, 150)
    }

    const handlePlaying = () => {
      if (pauseRecoveryTimer !== null) {
        clearTimeout(pauseRecoveryTimer)
        pauseRecoveryTimer = null
      }
      onNeedsForcePlayChange?.(false)
    }

    const handleVisibilityReturn = () => {
      if (!document.hidden && isStreamActive && video.srcObject && video.paused) {
        resumeLivePlayback()
      }
    }

    video.addEventListener('webkitbeginfullscreen', handleWebkitBeginFullscreen)
    video.addEventListener('webkitendfullscreen', handleWebkitEndFullscreen)
    video.addEventListener('pause', handlePause)
    video.addEventListener('playing', handlePlaying)
    document.addEventListener('visibilitychange', handleVisibilityReturn)

    return () => {
      disposed = true
      if (endFullscreenTimer !== null) {
        clearTimeout(endFullscreenTimer)
      }
      if (pauseRecoveryTimer !== null) {
        clearTimeout(pauseRecoveryTimer)
      }
      video.removeEventListener('webkitbeginfullscreen', handleWebkitBeginFullscreen)
      video.removeEventListener('webkitendfullscreen', handleWebkitEndFullscreen)
      video.removeEventListener('pause', handlePause)
      video.removeEventListener('playing', handlePlaying)
      document.removeEventListener('visibilitychange', handleVisibilityReturn)
    }
  }, [videoRef, isStreamActive, onFullScreenChange, onNeedsForcePlayChange])

  /**
   * Atalho na tecla F para alternar tela cheia (ignorando inputs/textareas/selects)
   */
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      if ((event.key === 'f' || event.key === 'F') && !event.ctrlKey && !event.metaKey && !event.altKey) {
        event.preventDefault()
        handleActivity()
        onToggleFullScreen()
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [handleActivity, onToggleFullScreen])

  /**
   * Auto-hide dos controles e cursor após inatividade do mouse/ponteiro/toque
   */
  useEffect(() => {
    if (keepControlsVisible || needsForcePlay) {
      clearInactivityTimer()
      return
    }

    scheduleControlsHide()
    return clearInactivityTimer
  }, [clearInactivityTimer, isFullScreen, keepControlsVisible, needsForcePlay, scheduleControlsHide])

  const controlsVisible = showControls || keepControlsVisible || needsForcePlay

  useEffect(() => {
    onControlsVisibilityChange?.(controlsVisible)
  }, [controlsVisible, onControlsVisibilityChange])

  /**
   * Duplo toque para alternar tela cheia em dispositivos móveis
   */
  const handleTouchTap = useCallback(() => {
    const now = Date.now()
    if (now - lastTapRef.current < 350) {
      onToggleFullScreen()
      lastTapRef.current = 0
    } else {
      lastTapRef.current = now
    }
  }, [onToggleFullScreen])

  return (
    <div
      ref={containerRef}
      onMouseMove={handleActivity}
      onPointerMove={handleActivity}
      onTouchStart={handleActivity}
      onClick={handleActivity}
      className={`relative flex-1 w-full h-full overflow-hidden flex items-center justify-center select-none ${
        isFullScreen
          ? 'bg-black rounded-none'
          : 'bg-m3-stage rounded-2xl sm:rounded-[28px]'
      } ${!controlsVisible ? 'cursor-none' : ''}`}
    >
      {/* Área do Vídeo WebRTC (duplo clique desktop / duplo toque mobile) */}
      <div
        className="w-full h-full flex items-center justify-center"
        onDoubleClick={onToggleFullScreen}
        onTouchEnd={handleTouchTap}
      >
        <video
          ref={videoRef}
          autoPlay
          playsInline
          muted
          onWaiting={() => setIsBuffering(true)}
          onStalled={() => setIsBuffering(true)}
          onPlaying={() => setIsBuffering(false)}
          onCanPlay={() => setIsBuffering(false)}
          onLoadedData={() => setIsBuffering(false)}
          className="w-full h-full object-contain pointer-events-none"
        />
      </div>

      {/* Reconexão / Sincronização discreta no topo sem piscar tela preta */}
      {(!isConnected || isBuffering) && !needsForcePlay && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-fade-in">
          <div className="bg-m3-container px-4 py-2 rounded-full border border-m3-outline-variant/50 shadow-md flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 text-m3-primary animate-spin shrink-0" />
            <span className="text-xs font-medium text-m3-on-surface tracking-wide">
              {!isConnected ? 'Reconectando à sala...' : 'Sincronizando transmissão...'}
            </span>
          </div>
        </div>
      )}

      {/* Overlay limpo para autoplay bloqueado (needsForcePlay) */}
      {needsForcePlay && (
        <div
          className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/75 animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onForcePlay()
            }}
            aria-label="Iniciar reprodução da transmissão"
            className="w-20 h-20 rounded-full bg-m3-primary text-m3-on-primary flex items-center justify-center shadow-lg hover:brightness-110 active:scale-95 transition-[transform,filter] duration-150 cursor-pointer"
          >
            <Play className="w-8 h-8 fill-current ml-1" />
          </button>
          <span className="px-4 py-1.5 rounded-full bg-m3-container border border-m3-outline-variant/50 text-xs font-medium text-m3-on-surface">
            Toque para iniciar a transmissão
          </span>
        </div>
      )}

      {/* Overlay estilo YouTube (Windowed vs Fullscreen) */}
      {!isFullScreen ? (
        <div
          aria-hidden={!controlsVisible}
          className={`absolute inset-x-0 bottom-0 h-16 pointer-events-none flex items-end justify-end px-3 pb-3 bg-none [@media(hover:hover)]:bg-gradient-to-t [@media(hover:hover)]:from-black/50 [@media(hover:hover)]:to-transparent z-30 transition-opacity duration-300 ${
            controlsVisible ? 'opacity-100' : 'opacity-0 [&_*]:!pointer-events-none'
          }`}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onToggleFullScreen()
            }}
            onTouchEnd={(e) => e.stopPropagation()}
            title="Tela cheia (F)"
            aria-label="Tela cheia"
            className="w-10 h-10 rounded-full bg-transparent text-white hover:bg-white/15 flex items-center justify-center transition-colors pointer-events-auto cursor-pointer"
          >
            <svg
              className="w-5 h-5"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d="M7 4H4v3" />
              <path d="M17 4h3v3" />
              <path d="M7 20H4v-3" />
              <path d="M17 20h3v-3" />
            </svg>
          </button>
        </div>
      ) : (
        <div
          aria-hidden={!controlsVisible}
          className={`absolute inset-x-0 bottom-0 pt-10 pb-[max(14px,env(safe-area-inset-bottom))] px-[max(16px,env(safe-area-inset-left))] pr-[max(16px,env(safe-area-inset-right))] bg-gradient-to-t from-black/85 via-black/45 to-transparent flex items-center justify-between gap-3 z-30 transition-opacity duration-300 ${
            controlsVisible ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none [&_*]:!pointer-events-none'
          }`}
        >
          {/* Esquerda: Indicador ao vivo + participantes sobre gradiente */}
          <div className="hidden sm:flex items-center gap-2 text-xs font-medium text-white/90 min-w-0 flex-1">
            <span
              className={`w-2 h-2 rounded-full shrink-0 ${
                isStreamActive ? 'bg-[#6DD58C]' : 'bg-white/40'
              }`}
            />
            <span className="truncate">
              {isStreamActive ? 'Ao vivo' : 'Offline'} • {viewerCount}{' '}
              {viewerCount === 1 ? 'participante' : 'participantes'}
            </span>
          </div>

          {/* Centro: Cápsula ActionDock compacta */}
          <div className="flex items-center justify-center mx-auto sm:mx-0">
            {children}
          </div>

          {/* Direita: Botão Sair da Tela Cheia estilo YouTube */}
          <div className="flex items-center justify-end sm:flex-1">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation()
                onToggleFullScreen()
              }}
              onTouchEnd={(e) => e.stopPropagation()}
              title="Sair da tela cheia (F)"
              aria-label="Sair da tela cheia"
              className="w-10 h-10 rounded-full bg-transparent text-white hover:bg-white/15 flex items-center justify-center transition-colors cursor-pointer shrink-0"
            >
              <svg
                className="w-5 h-5"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M4 10h4V6" />
                <path d="M20 10h-4V6" />
                <path d="M4 14h4v4" />
                <path d="M20 14h-4v4" />
              </svg>
            </button>
          </div>
        </div>
      )}

      {/* Gaveta Lateral em Fullscreen (fora da camada de auto-hide) */}
      {drawer}
    </div>
  )
}
