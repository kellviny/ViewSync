import { createSocketIOSignalingAdapter } from '../infrastructure/signaling/SocketIOSignalingAdapter'
import { createMediasoupConsumerAdapter } from '../infrastructure/streaming/MediasoupConsumerAdapter'
import type { SignalingPort } from './ports/SignalingPort'
import type { ConsumerPort } from './ports/ConsumerPort'

export type ViewerDeps = {
  signaling: SignalingPort
  consumer: ConsumerPort
}

export const createViewerCompositionRoot = (): ViewerDeps => {
  if (typeof window === 'undefined') {
    const signaling = createSocketIOSignalingAdapter('http://localhost:3000')
    const consumer = createMediasoupConsumerAdapter(signaling)
    return { signaling, consumer }
  }

  const { protocol, hostname, port, origin } = window.location
  const isStandaloneDev = port === '80' || port === '3001'
  const serverUrl = isStandaloneDev ? `${protocol}//${hostname}:3000` : origin
  const signaling = createSocketIOSignalingAdapter(serverUrl)
  const consumer = createMediasoupConsumerAdapter(signaling)
  return { signaling, consumer }
}

