import { useEffect, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  ExternalLink,
  Loader2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react'
import type { UpdateStatus } from '../../infrastructure/types/window'

const VISIBLE_STATES: ReadonlySet<UpdateStatus['state']> = new Set([
  'available',
  'downloading',
  'downloaded',
  'error',
])

const formatReleaseNotes = (raw?: string): string => {
  if (!raw) return ''
  return raw
    .replace(/<[^>]*>/g, ' ')
    .replace(/^#+\s+/gm, '')
    .replace(/\*\*(.*?)\*\*/g, '$1')
    .replace(/\*(.*?)\*/g, '$1')
    .replace(/\[(.*?)\]\(.*?\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
}

export const UpdateNotification = () => {
  const [status, setStatus] = useState<UpdateStatus | null>(null)
  const [isDismissed, setIsDismissed] = useState(false)

  useEffect(() => {
    const unsubscribe = window.mirrorAPI?.onUpdateStatus?.((incoming) => {
      setStatus((prev) => ({
        ...incoming,
        version: incoming.version ?? prev?.version,
        releaseNotes: incoming.releaseNotes ?? prev?.releaseNotes,
      }))

      if (VISIBLE_STATES.has(incoming.state)) {
        setIsDismissed(false)
      }
    })

    return () => {
      unsubscribe?.()
    }
  }, [])

  if (!status || isDismissed || !VISIBLE_STATES.has(status.state)) {
    return null
  }

  const percent = Math.min(100, Math.max(0, Math.round(status.percent ?? 0)))
  const notes = formatReleaseNotes(status.releaseNotes)

  const handleDownloadOrOpen = () => {
    if (status.manualUrl) {
      void window.mirrorAPI?.openReleasePage?.(status.manualUrl)
      return
    }
    void window.mirrorAPI?.downloadUpdate?.()
  }

  const handleInstall = () => {
    void window.mirrorAPI?.installUpdate?.()
  }

  const handleOpenFallbackRelease = () => {
    void window.mirrorAPI?.openReleasePage?.(status.manualUrl)
  }

  const isError = status.state === 'error'
  const isDownloaded = status.state === 'downloaded'
  const isDownloading = status.state === 'downloading'

  const borderColor = isError
    ? 'rgba(244,63,94,0.4)'
    : isDownloaded
      ? 'rgba(34,211,238,0.4)'
      : 'var(--vs-border-accent)'

  const shadowStyle = isDownloaded
    ? '0 16px 40px rgba(0,0,0,0.6), 0 0 20px var(--vs-live-glow)'
    : '0 16px 40px rgba(0,0,0,0.6), var(--vs-glow-sm)'

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed bottom-10 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] rounded-2xl p-4 backdrop-blur-xl animate-fade-up select-none"
      style={{
        background: 'var(--vs-bg-elevated)',
        border: `1px solid ${borderColor}`,
        boxShadow: shadowStyle,
        color: 'var(--vs-text)',
      }}
    >
      <div className="flex items-start gap-3">
        <div
          className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
          style={{
            background: isError
              ? 'rgba(244,63,94,0.15)'
              : isDownloaded
                ? 'rgba(34,211,238,0.15)'
                : 'var(--vs-accent-dim)',
            border: `1px solid ${borderColor}`,
            color: isError
              ? 'var(--vs-danger)'
              : isDownloaded
                ? 'var(--vs-live)'
                : 'var(--vs-neon)',
          }}
        >
          {isError ? (
            <AlertCircle className="w-4 h-4" />
          ) : isDownloaded ? (
            <CheckCircle2 className="w-4 h-4" />
          ) : isDownloading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            <Sparkles className="w-4 h-4" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center justify-between gap-2">
            <h4 className="text-xs font-bold tracking-wide text-white truncate">
              {status.state === 'available' && 'Atualização disponível'}
              {status.state === 'downloading' && 'Baixando atualização...'}
              {status.state === 'downloaded' && 'Pronta para instalar'}
              {status.state === 'error' && 'Falha na atualização'}
            </h4>

            <button
              type="button"
              onClick={() => setIsDismissed(true)}
              aria-label="Dispensar notificação de atualização"
              title="Dispensar"
              className="p-1 rounded-lg transition-colors cursor-pointer hover:bg-white/10 shrink-0"
              style={{ color: 'var(--vs-text-muted)' }}
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {status.version && (
            <span
              className="inline-block mt-0.5 text-[11px] font-semibold"
              style={{
                fontFamily: 'var(--font-mono)',
                color: isDownloaded ? 'var(--vs-live)' : 'var(--vs-neon)',
              }}
            >
              v{status.version}
            </span>
          )}

          {status.state === 'available' && (
            <p
              className="mt-1.5 text-xs leading-relaxed line-clamp-3"
              style={{ color: 'var(--vs-text-muted)' }}
            >
              {notes || 'Uma nova versão do ViewSync está disponível para download.'}
            </p>
          )}

          {status.state === 'downloading' && (
            <div className="mt-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span style={{ color: 'var(--vs-text-muted)' }}>Transferindo pacote</span>
                <span
                  className="font-bold"
                  style={{ fontFamily: 'var(--font-mono)', color: 'var(--vs-live)' }}
                >
                  {percent}%
                </span>
              </div>
              <div
                className="w-full h-1.5 rounded-full overflow-hidden"
                style={{ background: 'rgba(255,255,255,0.08)' }}
              >
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${percent}%`,
                    background: 'linear-gradient(90deg, var(--vs-accent), var(--vs-live))',
                    boxShadow: '0 0 10px var(--vs-live-glow)',
                  }}
                />
              </div>
            </div>
          )}

          {status.state === 'downloaded' && (
            <p
              className="mt-1.5 text-xs leading-relaxed"
              style={{ color: 'var(--vs-text-muted)' }}
            >
              O pacote foi baixado. Reinicie o aplicativo para aplicar a nova versão.
            </p>
          )}

          {status.state === 'error' && (
            <p
              className="mt-1.5 text-xs leading-relaxed line-clamp-2"
              style={{ color: 'var(--vs-text-muted)' }}
            >
              {status.message || 'Não foi possível concluir a atualização automática.'}
            </p>
          )}

          {status.state === 'available' && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleDownloadOrOpen}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold text-white cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-95"
                style={{
                  background: 'var(--vs-accent)',
                  boxShadow: 'var(--vs-glow-sm)',
                }}
              >
                {status.manualUrl ? (
                  <>
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>Abrir página de download</span>
                  </>
                ) : (
                  <>
                    <Download className="w-3.5 h-3.5" />
                    <span>Baixar atualização</span>
                  </>
                )}
              </button>
            </div>
          )}

          {status.state === 'downloaded' && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleInstall}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-bold cursor-pointer transition-all duration-150 hover:brightness-110 active:scale-95"
                style={{
                  background: 'var(--vs-live)',
                  color: '#0A0A0F',
                  boxShadow: 'var(--vs-glow-live)',
                }}
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar e instalar</span>
              </button>
            </div>
          )}

          {status.state === 'error' && (
            <div className="mt-3 flex items-center gap-2">
              <button
                type="button"
                onClick={handleOpenFallbackRelease}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer transition-colors hover:bg-white/10"
                style={{
                  background: 'rgba(255,255,255,0.06)',
                  border: '1px solid var(--vs-border)',
                }}
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Abrir página de download</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </aside>
  )
}
