import { randomUUID } from 'node:crypto'
import type {
  ChatMessage,
  ChatMode,
  HostStartStreamPayload,
  RoomMode,
  RoomPublicState,
  StreamConfig,
  ViewerJoinPayload,
  ViewerPresence,
} from './types'

type RoomRuntimeState = {
  isStreaming: boolean
  config: StreamConfig | null
}

type AddChatMessageInput = {
  senderId: string
  senderName: string
  senderRole: 'host' | 'student'
  recipient: 'all' | 'host' | string
  text: string
}

export class RoomSessionState {
  private roomState: RoomRuntimeState = {
    isStreaming: false,
    config: null,
  }

  private currentHostId: string | null = null
  private roomMode: RoomMode = 'normal'
  private roomPassword = ''
  private adminToken = Math.random().toString(36).substring(2, 15).toUpperCase()
  private activeViewers = new Set<string>() // Set of socketIds viewing the stream
  private connectedSockets = new Set<string>() // Set of socketIds currently connected to the room
  private socketToEnrollment = new Map<string, string>() // socketId -> enrollment
  private historicalSocketToEnrollment = new Map<string, string>() // socketId -> enrollment (persists across disconnects for report)
  private knownViewers = new Map<string, { enrollment: string; name: string }>() // enrollment -> identity
  private reconnectCounts = new Map<string, number>() // enrollment -> reconnect count
  private disconnectedEnrollments = new Set<string>() // enrollments currently offline after having joined
  private raisedHands = new Map<string, number>() // enrollment -> timestamp
  private chatMode: ChatMode = 'all'
  private chatPaused = false
  private filesEnabled = true
  private messages: ChatMessage[] = []
  private pinnedMessageId: string | null = null
  private adminSockets = new Set<string>()
  private streamStartTime: number | null = null
  private viewMetrics = new Map<string, { totalTimeMs: number; lastActiveAt: number | null }>()

  public onSocketConnected(socketId: string): void {
    void socketId
  }

  public isHostSocket(socketId: string): boolean {
    return this.currentHostId === socketId
  }

  public getHostId(): string | null {
    return this.currentHostId
  }

  public registerAdminSocket(socketId: string): void {
    this.adminSockets.add(socketId)
  }

  public unregisterAdminSocket(socketId: string): void {
    this.adminSockets.delete(socketId)
  }

  public isAdminSocket(socketId: string): boolean {
    return this.adminSockets.has(socketId)
  }

  public getAdminSockets(): string[] {
    return Array.from(this.adminSockets)
  }

  public setRoomMode(mode: RoomMode): void {
    if (!this.roomState.isStreaming) {
      this.roomMode = mode
    }
  }

  public getRoomMode(): RoomMode {
    return this.roomMode
  }

  public setChatMode(mode: ChatMode): void {
    this.chatMode = mode
  }

  public getChatMode(): ChatMode {
    return this.chatMode
  }

  public setChatPaused(paused: boolean): void {
    this.chatPaused = paused
  }

  public isChatPaused(): boolean {
    return this.chatPaused
  }

  public setFilesEnabled(enabled: boolean): void {
    this.filesEnabled = enabled
  }

  public getFilesEnabled(): boolean {
    return this.filesEnabled
  }

  public onHostStartStream(socketId: string, payload: HostStartStreamPayload): void {
    this.currentHostId = socketId
    this.activeViewers.delete(socketId)
    this.adminSockets.delete(socketId)
    this.roomPassword = payload.password || ''
    if (payload.config?.roomMode) {
      this.roomMode = payload.config.roomMode
    }
    this.roomState.isStreaming = true
    this.roomState.config = payload.config || null
    this.streamStartTime = Date.now()
    this.viewMetrics.clear()
  }

  public onHostStopStream(socketId: string): { report: any } | false {
    if (!this.isHostSocket(socketId)) return false
    const report = this.generateReport()
    this.resetRoom()
    return { report }
  }

  public onSocketDisconnect(socketId: string): void {
    const enrollment = this.socketToEnrollment.get(socketId)
    this.setViewerVisibility(socketId, false)
    this.activeViewers.delete(socketId)
    this.connectedSockets.delete(socketId)
    this.socketToEnrollment.delete(socketId)
    this.adminSockets.delete(socketId)

    if (enrollment && !this.hasActiveSocket(enrollment)) {
      this.disconnectedEnrollments.add(enrollment)
    }

    if (this.currentHostId === socketId) {
      this.resetRoom()
    }
  }

  public registerViewerIdentity(socketId: string, enrollment: string, name: string): void {
    if (this.isHostSocket(socketId)) return

    const previousEnrollment = this.socketToEnrollment.get(socketId)
    if (previousEnrollment && previousEnrollment !== enrollment) {
      this.socketToEnrollment.delete(socketId)
      if (!this.hasActiveSocket(previousEnrollment)) {
        this.disconnectedEnrollments.add(previousEnrollment)
      }
    }

    const isKnown = this.knownViewers.has(enrollment)
    const hasActive = this.hasActiveSocket(enrollment)

    // Incrementa apenas quando um aluno já conhecido volta após ter ficado sem nenhum socket ativo.
    if (isKnown && !hasActive) {
      this.reconnectCounts.set(enrollment, (this.reconnectCounts.get(enrollment) ?? 0) + 1)
    }

    this.disconnectedEnrollments.delete(enrollment)
    this.socketToEnrollment.set(socketId, enrollment)
    this.historicalSocketToEnrollment.set(socketId, enrollment)
    this.connectedSockets.add(socketId)
    this.knownViewers.set(enrollment, { enrollment, name })
  }

  public getViewerIdentity(socketId: string): { enrollment: string; name: string } | null {
    const enrollment = this.socketToEnrollment.get(socketId)
    if (!enrollment) return null
    return this.knownViewers.get(enrollment) || null
  }

  public getSocketsForEnrollment(enrollment: string): string[] {
    const sockets: string[] = []
    for (const [socketId, mappedEnrollment] of this.socketToEnrollment.entries()) {
      if (mappedEnrollment === enrollment && this.connectedSockets.has(socketId)) {
        sockets.push(socketId)
      }
    }
    return sockets
  }

  private hasActiveSocket(enrollment: string): boolean {
    return this.getSocketsForEnrollment(enrollment).length > 0
  }

  public isViewerAuthorized(payload: ViewerJoinPayload): boolean {
    if (!this.roomState.config?.hasPassword) return true
    return payload.password === this.roomPassword
  }

  public setViewerVisibility(socketId: string, isVisible: boolean): void {
    if (this.isHostSocket(socketId)) return
    if (!this.socketToEnrollment.has(socketId)) return

    let metrics = this.viewMetrics.get(socketId)
    if (!metrics) {
      metrics = { totalTimeMs: 0, lastActiveAt: null }
      this.viewMetrics.set(socketId, metrics)
    }

    if (isVisible) {
      this.activeViewers.add(socketId)
      if (metrics.lastActiveAt === null) {
        metrics.lastActiveAt = Date.now()
      }
    } else {
      this.activeViewers.delete(socketId)
      if (metrics.lastActiveAt !== null) {
        metrics.totalTimeMs += Date.now() - metrics.lastActiveAt
        metrics.lastActiveAt = null
      }
    }
  }

  public toggleHand(enrollment: string): boolean {
    if (!enrollment) return false
    if (this.raisedHands.has(enrollment)) {
      this.raisedHands.delete(enrollment)
      return false
    }
    this.raisedHands.set(enrollment, Date.now())
    return true
  }

  public lowerHand(enrollment: string): void {
    this.raisedHands.delete(enrollment)
  }

  public lowerAllHands(): void {
    this.raisedHands.clear()
  }

  public addChatMessage(input: AddChatMessageInput): ChatMessage {
    const message: ChatMessage = {
      id: randomUUID(),
      senderId: input.senderId,
      senderName: input.senderName,
      senderRole: input.senderRole,
      recipient: input.recipient,
      text: input.text,
      timestamp: Date.now(),
      isPinned: false,
    }
    this.messages.push(message)
    return message
  }

  public togglePinMessage(id: string): ChatMessage | null {
    const target = this.messages.find((msg) => msg.id === id)
    if (!target) return null

    if (this.pinnedMessageId === id) {
      this.pinnedMessageId = null
      target.isPinned = false
      return null
    }

    if (this.pinnedMessageId !== null) {
      const previous = this.messages.find((msg) => msg.id === this.pinnedMessageId)
      if (previous) previous.isPinned = false
    }

    this.pinnedMessageId = id
    target.isPinned = true
    return target
  }

  public getPinnedMessageId(): string | null {
    return this.pinnedMessageId
  }

  public clearChat(): void {
    this.messages = []
    this.pinnedMessageId = null
  }

  public getMessagesForViewer(enrollment: string): ChatMessage[] {
    return this.messages.filter(
      (msg) =>
        msg.recipient === 'all' ||
        msg.recipient === enrollment ||
        (msg.senderRole === 'student' && msg.senderId === enrollment)
    )
  }

  public getAllMessages(): ChatMessage[] {
    return [...this.messages]
  }

  private buildViewerPresenceList(): ViewerPresence[] {
    const presences: ViewerPresence[] = []

    for (const [enrollment, identity] of this.knownViewers.entries()) {
      // Find all connected sockets for this enrollment (user might have multiple tabs)
      let isOnline = false
      let isViewing = false
      let activeSocketId: string | undefined

      for (const [socketId, mappedEnrollment] of this.socketToEnrollment.entries()) {
        if (mappedEnrollment === enrollment) {
          if (this.connectedSockets.has(socketId)) {
            isOnline = true
            if (!activeSocketId) activeSocketId = socketId
          }
          if (this.activeViewers.has(socketId)) isViewing = true
        }
      }

      presences.push({
        ...(activeSocketId ? { socketId: activeSocketId } : {}),
        enrollment,
        name: identity.name,
        isViewing,
        isOnline,
        handRaisedAt: this.raisedHands.get(enrollment) ?? null,
        reconnectCount: this.reconnectCounts.get(enrollment) ?? 0,
      })
    }

    return presences
  }

  public buildPublicState(): RoomPublicState {
    const viewers = this.buildViewerPresenceList()
    const pinnedMessage =
      this.pinnedMessageId !== null
        ? this.messages.find((msg) => msg.id === this.pinnedMessageId) ?? null
        : null

    return {
      isStreaming: this.roomState.isStreaming,
      connectedCount: viewers.filter((v) => v.isOnline).length,
      activeViewersCount: viewers.filter((v) => v.isViewing).length,
      totalUniqueCount: viewers.length,
      roomMode: this.roomMode,
      chatMode: this.chatMode,
      chatPaused: this.chatPaused,
      filesEnabled: this.filesEnabled,
      pinnedMessage,
      config: this.roomState.config,
      hostId: this.currentHostId,
      viewers,
    }
  }

  private generateReport(): any {
    if (!this.streamStartTime) return null
    const durationMs = Date.now() - this.streamStartTime

    // Force update active viewers to flush current time into totalTimeMs
    for (const socketId of this.activeViewers) {
      const metrics = this.viewMetrics.get(socketId)
      if (metrics && metrics.lastActiveAt !== null) {
        metrics.totalTimeMs += Date.now() - metrics.lastActiveAt
        metrics.lastActiveAt = Date.now()
      }
    }

    const viewersReport = Array.from(this.knownViewers.values())
      .map((identity) => {
        let totalTimeMs = 0
        for (const [socketId, mappedEnrollment] of this.historicalSocketToEnrollment.entries()) {
          if (mappedEnrollment === identity.enrollment) {
            const metrics = this.viewMetrics.get(socketId)
            if (metrics) totalTimeMs += metrics.totalTimeMs
          }
        }
        return {
          enrollment: identity.enrollment,
          name: identity.name,
          totalTimeMs,
        }
      })
      .filter((v) => v.totalTimeMs > 0)
      .sort((a, b) => a.totalTimeMs - b.totalTimeMs)

    let totalAllTime = 0
    viewersReport.forEach((v) => (totalAllTime += v.totalTimeMs))

    return {
      durationMs,
      averageTimeMs: viewersReport.length > 0 ? totalAllTime / viewersReport.length : 0,
      minViewer: viewersReport.length > 0 ? viewersReport[0] : null,
      maxViewer: viewersReport.length > 0 ? viewersReport[viewersReport.length - 1] : null,
      viewers: viewersReport,
    }
  }

  private resetRoom(): void {
    this.currentHostId = null
    this.roomPassword = ''
    this.adminToken = Math.random().toString(36).substring(2, 15).toUpperCase()
    this.roomState.isStreaming = false
    this.roomState.config = null
    this.activeViewers.clear()
    this.connectedSockets.clear()
    this.socketToEnrollment.clear()
    this.historicalSocketToEnrollment.clear()
    this.knownViewers.clear()
    this.reconnectCounts.clear()
    this.disconnectedEnrollments.clear()
    this.raisedHands.clear()
    this.messages = []
    this.pinnedMessageId = null
    this.adminSockets.clear()
    this.chatPaused = false
    this.viewMetrics.clear()
    this.streamStartTime = null
  }

  public getAdminToken(): string {
    return this.adminToken
  }
}
