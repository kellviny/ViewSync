import { Play } from 'lucide-react'
import type { RefObject } from 'react'

export type VideoPlayerProps = {
  videoRef: RefObject<HTMLVideoElement | null>
  isFullScreen: boolean
  needsForcePlay: boolean
  onForcePlay: () => void
  onDoubleClickStage?: () => void
}

export const VideoPlayer = ({
  videoRef,
  isFullScreen,
  needsForcePlay,
  onForcePlay,
  onDoubleClickStage,
}: VideoPlayerProps) => (
  <div
    id="viewer-video-stage"
    onDoubleClick={onDoubleClickStage}
    className={`flex-1 min-w-0 min-h-0 flex items-center justify-center bg-[var(--m3-surface)] ${
      isFullScreen ? 'p-0' : 'p-2 sm:p-3 md:p-4'
    }`}
  >
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-[var(--m3-surface-dim)] ${
        isFullScreen ? 'rounded-none' : 'rounded-2xl ring-1 ring-white/10 shadow-xl'
      }`}
    >
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className="w-full h-full object-contain select-none"
      />

      {needsForcePlay && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-black/65 backdrop-blur-xs p-4 text-center m3-animate-in">
          <button
            type="button"
            onClick={(event) => {
              event.stopPropagation()
              onForcePlay()
            }}
            aria-label="Clique para assistir ao vivo"
            title="Iniciar reprodução da transmissão"
            className="m3-btn-filled min-h-12 px-6 rounded-full bg-[var(--m3-primary)] text-[var(--m3-on-primary)] font-semibold text-sm shadow-lg"
          >
            <Play className="w-5 h-5 fill-current" aria-hidden="true" />
            <span>Clique para assistir ao vivo</span>
          </button>
          <p className="text-xs text-[var(--m3-on-surface-variant)]">
            Seu navegador pausou a reprodução automática do vídeo.
          </p>
        </div>
      )}
    </div>
  </div>
)
