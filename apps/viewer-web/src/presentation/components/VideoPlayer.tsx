import type React from 'react'
import { useCallback, useEffect, useRef, useState } from 'react'
import { Loader2, Play } from 'lucide-react'

const CONTROLS_INACTIVITY_TIMEOUT_MS = 2500

interface VideoPlayerProps {
  videoRef: React.RefObject<HTMLVideoElement | null>
  containerRef: React.RefObject<HTMLDivElement | null>
  isConnected: boolean
  isFullScreen: boolean
  needsForcePlay: boolean
  keepControlsVisible?: boolean
  onControlsVisibilityChange?: (visible: boolean) => void
  onToggleFullScreen: () => void
  onForcePlay: () => void
  children?: React.ReactNode
  drawer?: React.ReactNode
}

export const VideoPlayer = ({
  videoRef,
  containerRef,
  isConnected,
  isFullScreen,
  needsForcePlay,
  keepControlsVisible = false,
  onControlsVisibilityChange,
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
   * Screen WakeLock: impede que a tela do notebook ou celular do aluno apague durante a aula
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
   * Auto-hide dos controles, doca e cursor após inatividade do mouse/ponteiro/toque
   * tanto no modo normal quanto em tela cheia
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
      className={`relative flex-1 w-full h-full bg-vs-surface-stage overflow-hidden flex items-center justify-center select-none ${
        isFullScreen ? 'rounded-none' : 'rounded-2xl ring-1 ring-white/10'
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
          className={`w-full h-full object-contain pointer-events-none ${
            isFullScreen ? 'rounded-none' : 'rounded-2xl'
          }`}
        />
      </div>

      {/* Reconexão / Sincronização discreta no topo sem piscar tela preta */}
      {(!isConnected || isBuffering) && !needsForcePlay && (
        <div className="absolute top-4 left-1/2 -translate-x-1/2 z-30 pointer-events-none animate-fade-in">
          <div className="glass-panel px-4 py-2 rounded-full border border-white/15 shadow-xl flex items-center gap-2.5">
            <Loader2 className="w-4 h-4 text-vs-primary animate-spin shrink-0" />
            <span className="text-xs font-medium text-vs-text-primary tracking-wide">
              {!isConnected ? 'Reconectando à sala...' : 'Sincronizando transmissão...'}
            </span>
          </div>
        </div>
      )}

      {/* Overlay limpo para autoplay bloqueado (needsForcePlay) */}
      {needsForcePlay && (
        <div
          className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-4 bg-black/65 backdrop-blur-md animate-fade-in"
          onClick={(e) => e.stopPropagation()}
        >
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation()
              onForcePlay()
            }}
            aria-label="Iniciar reprodução da aula"
            className="w-20 h-20 rounded-full bg-vs-primary text-vs-on-primary flex items-center justify-center shadow-2xl shadow-vs-primary/25 hover:brightness-110 active:scale-95 transition-all cursor-pointer"
          >
            <Play className="w-8 h-8 fill-current ml-1" />
          </button>
          <span className="px-4 py-1.5 rounded-full glass-panel text-xs font-medium text-vs-text-primary">
            Toque para iniciar a transmissão
          </span>
        </div>
      )}

      {/* Botão de Tela Cheia quadrado estilo YouTube no canto inferior direito */}
      <div
        aria-hidden={!controlsVisible}
        className={`absolute bottom-16 right-3 sm:bottom-4 sm:right-4 z-40 transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 pointer-events-none [&_*]:!pointer-events-none'
        }`}
      >
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onToggleFullScreen()
          }}
          onTouchEnd={(e) => e.stopPropagation()}
          title={isFullScreen ? 'Sair da tela cheia (F)' : 'Tela cheia (F)'}
          aria-label={isFullScreen ? 'Sair da tela cheia' : 'Tela cheia'}
          className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-black/60 hover:bg-black/85 border border-white/15 flex items-center justify-center text-white/90 hover:text-white transition-all backdrop-blur-md shadow-lg pointer-events-auto cursor-pointer"
        >
          {isFullScreen ? (
            <svg
              className="w-4 h-4 sm:w-5 sm:h-5"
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
          ) : (
            <svg
              className="w-4 h-4 sm:w-5 sm:h-5"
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
          )}
        </button>
      </div>

      {/* Camada de controles flutuantes (ActionDock) */}
      <div
        aria-hidden={!controlsVisible}
        className={`absolute inset-0 w-full h-full pointer-events-none z-30 transition-opacity duration-300 ${
          controlsVisible ? 'opacity-100' : 'opacity-0 [&_*]:!pointer-events-none'
        }`}
      >
        {children}
      </div>

      {/* Gaveta Lateral (fora da camada de auto-hide, dentro do container fullscreen) */}
      {drawer}
    </div>
  )
}
