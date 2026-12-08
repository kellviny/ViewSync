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

  const accentColor = isError
    ? 'var(--m3-error)'
    : isDownloaded
      ? 'var(--m3-tertiary)'
      : 'var(--m3-primary)'

  const iconContainerClass = isError
    ? 'bg-m3-error-container text-m3-on-error-container'
    : isDownloaded
      ? 'bg-m3-tertiary-container text-m3-on-tertiary-container'
      : 'bg-m3-secondary-container text-m3-on-secondary-container'

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed bottom-10 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] bg-m3-surface border border-m3-outline-variant/55 rounded-2xl p-4 shadow-2xl animate-fade-up select-none text-m3-on-surface"
    >
      <button
        type="button"
        onClick={() => setIsDismissed(true)}
        aria-label="Dispensar notificação de atualização"
        title="Fechar"
        className="absolute top-3 right-3 p-1 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant hover:text-m3-on-surface transition-colors cursor-pointer"
      >
        <X className="w-3.5 h-3.5" />
      </button>

      <div className="flex items-start gap-3 pr-5">
        <div
          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 ${iconContainerClass}`}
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
          <h4 className="text-xs font-semibold text-m3-on-surface truncate">
            {status.state === 'available' && 'Atualização disponível'}
            {status.state === 'downloading' && 'Baixando atualização...'}
            {status.state === 'downloaded' && 'Pronta para instalar'}
            {status.state === 'error' && 'Falha na atualização'}
          </h4>

          {status.version && (
            <span
              className="inline-block mt-0.5 text-[11px] font-semibold font-mono"
              style={{ color: accentColor }}
            >
              v{status.version}
            </span>
          )}

          {status.state === 'available' && (
            <p className="mt-1.5 text-xs leading-relaxed line-clamp-3 text-m3-on-surface-variant">
              {notes || 'Uma nova versão do ViewSync está disponível para download.'}
            </p>
          )}

          {status.state === 'downloading' && (
            <div className="mt-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-m3-on-surface-variant">Transferindo pacote</span>
                <span className="font-semibold font-mono text-m3-primary">
                  {percent}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full overflow-hidden bg-m3-container-highest">
                <div
                  className="h-full rounded-full transition-all duration-200 bg-m3-primary"
                  style={{ width: `${percent}%` }}
                />
              </div>
            </div>
          )}

          {status.state === 'downloaded' && (
            <p className="mt-1.5 text-xs leading-relaxed text-m3-on-surface-variant">
              O pacote foi baixado. Reinicie o aplicativo para aplicar a nova versão.
            </p>
          )}

          {status.state === 'error' && (
            <p className="mt-1.5 text-xs leading-relaxed line-clamp-2 text-m3-on-surface-variant">
              {status.message || 'Não foi possível concluir a atualização automática.'}
            </p>
          )}

          {status.state === 'available' && (
            <div className="mt-3">
              <button
                type="button"
                onClick={handleDownloadOrOpen}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-m3-primary text-m3-on-primary m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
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
            <div className="mt-3">
              <button
                type="button"
                onClick={handleInstall}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-m3-tertiary text-m3-surface m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reiniciar e instalar</span>
              </button>
            </div>
          )}

          {status.state === 'error' && (
            <div className="mt-3">
              <button
                type="button"
                onClick={handleOpenFallbackRelease}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium bg-m3-container-high hover:bg-m3-container-highest border border-m3-outline-variant/45 text-m3-on-surface m3-state-layer m3-shape-morph cursor-pointer"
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
