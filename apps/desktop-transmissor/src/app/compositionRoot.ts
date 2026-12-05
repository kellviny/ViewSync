import { createBrowserClipboardAdapter } from '../infrastructure/clipboard/browserClipboardAdapter'
import { createElectronDesktopSourcesAdapter } from '../infrastructure/desktop/electronDesktopSourcesAdapter'
import { createScreenCaptureAdapter } from '../infrastructure/desktop/screenCaptureAdapter'
import { createSocketIoSignalingClient } from '../infrastructure/signaling/socketIoSignalingClient'
import { createMediasoupProducerAdapter } from '../infrastructure/streaming/mediasoupProducerAdapter'

const DEFAULT_SIGNALING_PORT = 3000
const FALLBACK_SIGNALING_URLS = ['http://localhost:3000', 'http://localhost:8080']

const resolveSignalingUrl = async (): Promise<string> => {
  try {
    const port = await window.ipcRenderer?.invoke?.('get-server-port')
    if (typeof port === 'number' && Number.isInteger(port) && port > 0 && port <= 65535) {
      return `http://localhost:${port}`
    }
  } catch {
    // Fallback para a porta padrão quando o canal IPC não estiver disponível.
  }

  return `http://localhost:${DEFAULT_SIGNALING_PORT}`
}

export const createDesktopTransmissorCompositionRoot = () => {
  const signaling = createSocketIoSignalingClient(`http://localhost:${DEFAULT_SIGNALING_PORT}`, {
    fallbackUrls: FALLBACK_SIGNALING_URLS,
    resolveUrl: resolveSignalingUrl,
  })
  const producer = createMediasoupProducerAdapter(signaling)
  const desktopSources = createElectronDesktopSourcesAdapter()
  const screenCapture = createScreenCaptureAdapter()
  const clipboard = createBrowserClipboardAdapter()

  return {
    clipboard,
    desktopSources,
    producer,
    screenCapture,
    signaling,
  }
}

