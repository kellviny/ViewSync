import { io, type Socket } from 'socket.io-client'
import type { FilesUpdatePayload, SignalingPort } from '../../application/ports/SignalingPort'
import type { ChatMessage, RoomState, SharedFile } from '../../domain/models/RoomState'
import type { ServerInfo } from '../../domain/models/ServerInfo'
import { getServerOrigin } from './serverOrigin'

export { getServerOrigin }

export const createSocketIOSignalingAdapter = (serverUrl: string): SignalingPort => {
  const socket: Socket = io(serverUrl, { reconnectionDelay: 1000, reconnectionAttempts: Infinity })

  const on = <T>(event: string, cb: (arg: T) => void): (() => void) => {
    socket.on(event, cb)
    return () => socket.off(event, cb)
  }

  return {
    onConnect: (cb) => on('connect', cb),
    onDisconnect: (cb) => on('disconnect', cb),
    onRoomState: (cb) => on<RoomState>('room:state_update', cb),
    onAuthorized: (cb) => on('viewer:authorized', cb),
    onKicked: (cb) => {
      const handler = (payload?: string | { reason?: string; message?: string }) => {
        if (typeof payload === 'string') {
          cb(payload)
          return
        }
        cb(payload?.reason ?? payload?.message)
      }
      socket.on('viewer:kicked', handler)
      return () => socket.off('viewer:kicked', handler)
    },
    onNewProducer: (cb) => {
      const handler = ({ producerId }: { producerId: string }) => cb(producerId)
      socket.on('mediasoup:newProducer', handler)
      return () => socket.off('mediasoup:newProducer', handler)
    },
    onError: (cb) => on<string>('error', cb),
    onServerInfo: (cb) => on<ServerInfo>('server:info', cb),

    onChatHistory: (cb) => {
      const handler = (payload: ChatMessage[] | { messages?: ChatMessage[] }) => {
        const list = Array.isArray(payload) ? payload : (payload?.messages ?? [])
        cb(list)
      }
      socket.on('chat:history', handler)
      return () => socket.off('chat:history', handler)
    },
    onChatMessage: (cb) => on<ChatMessage>('chat:message', cb),
    onChatCleared: (cb) => on('chat:cleared', cb),
    onFilesUpdate: (cb) => {
      const handler = (payload: SharedFile[] | { enabled?: boolean; files?: SharedFile[] }): void => {
        if (Array.isArray(payload)) {
          cb({ files: payload } satisfies FilesUpdatePayload)
          return
        }
        cb({
          enabled: typeof payload?.enabled === 'boolean' ? payload.enabled : undefined,
          files: payload?.files ?? [],
        })
      }
      socket.on('files:update', handler)
      return () => socket.off('files:update', handler)
    },

    joinRoom: (password, identity) =>
      socket.emit('viewer:join', {
        password,
        viewerEnrollment: identity.enrollment,
        viewerName: identity.name,
      }),
    leaveRoom: () => {
      socket.disconnect()
      socket.connect()
    },
    reportVisibility: (isVisible) => socket.emit('viewer:visibility_change', isVisible),

    sendChatMessage: (text, recipient = 'all') =>
      socket.emit('chat:send', { text, recipient }),

    toggleHand: (onAck) =>
      socket.emit('hand:toggle', (res?: { raised?: boolean }) => {
        if (typeof res?.raised === 'boolean') {
          onAck?.(res.raised)
        }
      }),

    getServerOrigin: () => serverUrl,
    getSocketId: () => socket.id ?? null,

    getRouterRtpCapabilities: () =>
      new Promise((resolve) => socket.emit('mediasoup:getRouterRtpCapabilities', resolve)),

    createWebRtcTransport: () =>
      new Promise((resolve) => socket.emit('mediasoup:createWebRtcTransport', { direction: 'recv' }, resolve)),

    connectWebRtcTransport: (transportId, dtlsParameters) =>
      new Promise<void>((resolve) => {
        socket.emit('mediasoup:connectWebRtcTransport', { transportId, dtlsParameters }, () => resolve())
      }),

    consumeStream: (params) =>
      new Promise((resolve) => socket.emit('mediasoup:consume', params, resolve)),

    resumeConsumer: (transportId, consumerId) =>
      new Promise((resolve) => socket.emit('mediasoup:resume', { transportId, consumerId }, resolve)),

    dispose: () => socket.disconnect(),
  }
}
