import type {
  ChatMessage,
  ChatMode,
  RoomState,
  SharedFile,
  StreamReport,
  StudentUpload,
} from '../../domain/models/RoomState'
import type { ServerInfo } from '../../domain/models/ServerInfo'
import type { RoomMode, StreamConfig } from '../../domain/models/StreamConfig'

export type WebRtcTransportDirection = 'send' | 'recv'

export type SignalingPort = {
  onConnectChange: (cb: (connected: boolean) => void) => () => void
  onServerInfo: (cb: (info: ServerInfo) => void) => () => void
  onRoomState: (cb: (state: RoomState) => void) => () => void

  getRouterRtpCapabilities: () => Promise<unknown>
  createWebRtcTransport: (direction: WebRtcTransportDirection) => Promise<unknown>
  connectWebRtcTransport: (transportId: string, dtlsParameters: unknown) => Promise<void>
  produce: (transportId: string, kind: 'video' | 'audio', rtpParameters: any) => Promise<{ id: string }>

  hostStartStream: (config: StreamConfig, password: string) => Promise<{ adminToken: string }>
  hostStopStream: () => void
  requestServerInfo?: () => void
  hostSetRoomMode?: (roomMode: RoomMode) => void
  hostSetNetwork?: (ip: string, network: string) => void
  onStreamReport?: (cb: (report: StreamReport) => void) => () => void

  onChatHistory?: (cb: (messages: ChatMessage[]) => void) => () => void
  onChatMessage?: (cb: (message: ChatMessage) => void) => () => void
  onChatCleared?: (cb: () => void) => () => void
  onFilesUpdate?: (cb: (files: SharedFile[]) => void) => () => void
  onUploadsUpdate?: (cb: (uploads: StudentUpload[]) => void) => () => void

  sendChatMessage?: (text: string, recipient: 'all' | string) => void
  pinChatMessage?: (messageId: string | null) => void
  clearChat?: () => void
  setChatMode?: (mode: ChatMode) => void
  setChatPaused?: (paused: boolean) => void
  lowerHand?: (enrollment: string) => void
  lowerAllHands?: () => void
  addFile?: (filePath: string) => void
  removeFile?: (fileId: string) => void
  setFilesEnabled?: (enabled: boolean) => void
  setStudentUploadsEnabled?: (enabled: boolean) => void
  setMaxUploadSizeMb?: (mb: number) => void
  setRoomLocked?: (locked: boolean) => void
  kickViewer?: (enrollment: string) => void

  dispose: () => void
}
