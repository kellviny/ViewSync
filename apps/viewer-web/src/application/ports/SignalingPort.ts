import type { ChatMessage, RoomState, SharedFile } from '../../domain/models/RoomState'
import type { ServerInfo } from '../../domain/models/ServerInfo'

export type ViewerIdentity = {
  enrollment: string
  name: string
}

export type FilesUpdatePayload = {
  files: SharedFile[]
  enabled?: boolean
}

export type SignalingPort = {
  /** Escuta mudanças de conexão com o servidor. */
  onConnect: (cb: () => void) => () => void
  onDisconnect: (cb: () => void) => () => void

  /** Escuta atualizações do estado da sala. */
  onRoomState: (cb: (state: RoomState) => void) => () => void

  /** Escuta quando o viewer é autorizado a entrar. */
  onAuthorized: (cb: () => void) => () => void

  /** Escuta quando o viewer é removido da sala pelo anfitrião. */
  onKicked: (cb: (reason?: string) => void) => () => void

  /** Escuta quando um novo producer aparece. */
  onNewProducer: (cb: (producerId: string) => void) => () => void

  /** Escuta erros vindos do servidor. */
  onError: (cb: (msg: string) => void) => () => void

  /** Escuta informações do servidor/transmissor. */
  onServerInfo: (cb: (info: ServerInfo) => void) => () => void

  /** Eventos de chat e arquivos em tempo real. */
  onChatHistory: (cb: (messages: ChatMessage[]) => void) => () => void
  onChatMessage: (cb: (message: ChatMessage) => void) => () => void
  onChatCleared: (cb: () => void) => () => void
  onFilesUpdate: (cb: (payload: FilesUpdatePayload) => void) => () => void

  /** Tenta entrar na sala com uma senha. */
  joinRoom: (password: string, identity: ViewerIdentity) => void

  /** Sai da sala atual e reinicia a conexão anônima para permitir troca de identificação. */
  leaveRoom: () => void

  /** Notifica o servidor sobre mudança de visibilidade da aba. */
  reportVisibility: (isVisible: boolean) => void

  /** Envia mensagem no chat (pública ou privada para o anfitrião). */
  sendChatMessage: (text: string, recipient?: string) => void

  /** Alterna o estado da mão levantada do participante. */
  toggleHand: (onAck?: (raised: boolean) => void) => void

  /** Retorna a origem HTTP/WebSocket do servidor de sinalização. */
  getServerOrigin: () => string

  /** Retorna o socket.id atual quando conectado. */
  getSocketId: () => string | null

  /** Métodos de sinalização mediasoup. */
  getRouterRtpCapabilities: () => Promise<unknown>
  createWebRtcTransport: (direction: 'recv') => Promise<unknown>
  connectWebRtcTransport: (transportId: string, dtlsParameters: unknown) => Promise<void>
  consumeStream: (params: { transportId: string; producerId: string; rtpCapabilities: unknown }) => Promise<unknown>
  resumeConsumer: (transportId: string, consumerId: string) => Promise<void>

  dispose: () => void
}
