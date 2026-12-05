import { createSocketIOSignalingAdapter } from '../infrastructure/signaling/SocketIOSignalingAdapter'
import { createMediasoupConsumerAdapter } from '../infrastructure/streaming/MediasoupConsumerAdapter'
import type { SignalingPort } from './ports/SignalingPort'
import type { ConsumerPort } from './ports/ConsumerPort'

export type ViewerDeps = {
  signaling: SignalingPort
  consumer: ConsumerPort
}

export const createViewerCompositionRoot = (): ViewerDeps => {
  let serverUrl = 'http://localhost:3000'
  if (typeof window !== 'undefined') {
    const { protocol, hostname, port, origin } = window.location
    // Em produção (servido pelo Electron na porta 3000 ou fallback 8080), usa a mesma origem.
    // Em dev isolado (Next.js na porta 80/3001), aponta para o signaling na porta 3000.
    serverUrl = port === '3001' || port === '80' || !port ? `${protocol}//${hostname}:3000` : origin
  }
  const signaling = createSocketIOSignalingAdapter(serverUrl)
  const consumer = createMediasoupConsumerAdapter(signaling)
  return { signaling, consumer }
}
