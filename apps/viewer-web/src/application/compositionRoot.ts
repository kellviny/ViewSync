import { createSocketIOSignalingAdapter } from '../infrastructure/signaling/SocketIOSignalingAdapter'
import { getServerOrigin } from '../infrastructure/signaling/serverOrigin'
import { createMediasoupConsumerAdapter } from '../infrastructure/streaming/MediasoupConsumerAdapter'
import type { SignalingPort } from './ports/SignalingPort'
import type { ConsumerPort } from './ports/ConsumerPort'

export type ViewerDeps = {
  signaling: SignalingPort
  consumer: ConsumerPort
}

export { getServerOrigin }

export const createViewerCompositionRoot = (): ViewerDeps => {
  const serverUrl = getServerOrigin()
  const signaling = createSocketIOSignalingAdapter(serverUrl)
  const consumer = createMediasoupConsumerAdapter(signaling)
  return { signaling, consumer }
}
