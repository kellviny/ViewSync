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

  const accentBorder = isError
    ? 'rgba(242, 139, 130, 0.35)'
    : isDownloaded
      ? 'rgba(70, 211, 120, 0.35)'
      : 'rgba(168, 199, 250, 0.3)'

  const accentBg = isError
    ? 'rgba(242, 139, 130, 0.14)'
    : isDownloaded
      ? 'rgba(70, 211, 120, 0.14)'
      : 'rgba(168, 199, 250, 0.14)'

  const accentColor = isError
    ? 'var(--vs-danger)'
    : isDownloaded
      ? 'var(--vs-live)'
      : 'var(--vs-primary)'

  return (
    <aside
      role="status"
      aria-live="polite"
      className="fixed bottom-10 right-4 z-50 w-80 max-w-[calc(100vw-2rem)] bg-[#1a1a1e]/95 backdrop-blur-md border rounded-2xl p-4 shadow-2xl animate-fade-up select-none"
      style={{
        borderColor: accentBorder,
        color: 'var(--vs-text-primary)',
      }}
    >
      <button
        type="button"
        onClick={() => setIsDismissed(true)}
        aria-label="Dispensar notificação de atualização"
        title="Fechar"
        className="absolute top-3 right-3 p-1 rounded-full hover:bg-white/10 transition-colors cursor-pointer"
        style={{ color: 'var(--vs-text-secondary)' }}
      >
        <X className="w-3.5 h-3.5" />
      </button>

      <div className="flex items-start gap-3 pr-5">
        <div
          className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5"
          style={{
            background: accentBg,
            border: `1px solid ${accentBorder}`,
            color: accentColor,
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
          <h4 className="text-xs font-semibold text-[#e3e3e3] truncate">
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
            <p
              className="mt-1.5 text-xs leading-relaxed line-clamp-3"
              style={{ color: 'var(--vs-text-secondary)' }}
            >
              {notes || 'Uma nova versão do ViewSync está disponível para download.'}
            </p>
          )}

          {status.state === 'downloading' && (
            <div className="mt-2.5 space-y-1.5">
              <div className="flex items-center justify-between text-[11px]">
                <span style={{ color: 'var(--vs-text-secondary)' }}>Transferindo pacote</span>
                <span className="font-semibold font-mono" style={{ color: 'var(--vs-primary)' }}>
                  {percent}%
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full overflow-hidden bg-white/10">
                <div
                  className="h-full rounded-full transition-all duration-200"
                  style={{
                    width: `${percent}%`,
                    background: 'var(--vs-primary)',
                  }}
                />
              </div>
            </div>
          )}

          {status.state === 'downloaded' && (
            <p
              className="mt-1.5 text-xs leading-relaxed"
              style={{ color: 'var(--vs-text-secondary)' }}
            >
              O pacote foi baixado. Reinicie o aplicativo para aplicar a nova versão.
            </p>
          )}

          {status.state === 'error' && (
            <p
              className="mt-1.5 text-xs leading-relaxed line-clamp-2"
              style={{ color: 'var(--vs-text-secondary)' }}
            >
              {status.message || 'Não foi possível concluir a atualização automática.'}
            </p>
          )}

          {status.state === 'available' && (
            <div className="mt-3">
              <button
                type="button"
                onClick={handleDownloadOrOpen}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-m3 hover:brightness-110 active:scale-95"
                style={{
                  background: 'var(--vs-primary)',
                  color: 'var(--vs-on-primary)',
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
            <div className="mt-3">
              <button
                type="button"
                onClick={handleInstall}
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold cursor-pointer transition-m3 hover:brightness-110 active:scale-95"
                style={{
                  background: 'var(--vs-live)',
                  color: '#052e16',
                }}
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
                className="w-full flex items-center justify-center gap-1.5 px-4 py-2 rounded-full text-xs font-medium text-[#e3e3e3] cursor-pointer transition-m3 hover:bg-white/10"
                style={{
                  background: 'var(--vs-surface-container)',
                  border: '1px solid rgba(255, 255, 255, 0.1)',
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
