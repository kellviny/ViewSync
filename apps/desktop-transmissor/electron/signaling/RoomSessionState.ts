import { randomUUID } from 'node:crypto'
import type {
  ChatMessage,
  ChatMode,
  HostStartStreamPayload,
  RoomMode,
  RoomPublicState,
  StreamConfig,
  StreamReport,
  StreamReportViewer,
  StudentUpload,
  ViewerJoinPayload,
  ViewerPresence,
} from './types'

type RoomRuntimeState = {
  isStreaming: boolean
  config: StreamConfig | null
}

type EnrollmentMetrics = {
  firstJoinedAt: number
  lastLeftAt: number | null
  totalFocusTimeMs: number
  focusStartedAt: number | null
  focusLossCount: number
  awayTimeMs: number
  awayStartedAt: number | null
  interactionsCount: number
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
  private roomLocked = false
  private adminToken = Math.random().toString(36).substring(2, 15).toUpperCase()
  private activeViewers = new Set<string>() // Set of socketIds viewing the stream
  private connectedSockets = new Set<string>() // Set of socketIds currently connected to the room
  private socketToEnrollment = new Map<string, string>() // socketId -> enrollment
  private knownViewers = new Map<string, { enrollment: string; name: string }>() // enrollment -> identity
  private reconnectCounts = new Map<string, number>() // enrollment -> reconnect count
  private disconnectedEnrollments = new Set<string>() // enrollments currently offline after having joined
  private kickedEnrollments = new Set<string>() // enrollments removidos por moderação na sessão atual
  private raisedHands = new Map<string, number>() // enrollment -> timestamp
  private chatMode: ChatMode = 'all'
  private chatPaused = false
  private filesEnabled = true
  private studentUploadsEnabled = false
  private maxUploadSizeMb = 10
  private studentUploads: StudentUpload[] = []
  private uploadCountByEnrollment = new Map<string, number>()
  private messages: ChatMessage[] = []
  private pinnedMessageId: string | null = null
  private adminSockets = new Set<string>()
  private streamStartTime: number | null = null
  private enrollmentMetrics = new Map<string, EnrollmentMetrics>()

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

  public setStudentUploadsEnabled(enabled: boolean): void {
    this.studentUploadsEnabled = Boolean(enabled)
  }

  public isStudentUploadsEnabled(): boolean {
    return this.studentUploadsEnabled
  }

  public setMaxUploadSizeMb(mb: number): void {
    if (typeof mb !== 'number' || !Number.isFinite(mb)) return
    if (mb >= 1 && mb <= 100) {
      this.maxUploadSizeMb = mb
    }
  }

  public getMaxUploadSizeMb(): number {
    return this.maxUploadSizeMb
  }

  public addStudentUpload(upload: StudentUpload): void {
    this.studentUploads.push(upload)
    const key = upload.enrollment.trim().toUpperCase()
    this.uploadCountByEnrollment.set(key, (this.uploadCountByEnrollment.get(key) ?? 0) + 1)
  }

  public getStudentUploads(): StudentUpload[] {
    return [...this.studentUploads]
  }

  public getUploadCountForEnrollment(enrollment: string): number {
    const key = enrollment.trim().toUpperCase()
    return this.uploadCountByEnrollment.get(key) ?? 0
  }

  public getKnownViewer(enrollment: string): { enrollment: string; name: string } | null {
    return this.knownViewers.get(enrollment) ?? null
  }

  public setRoomLocked(locked: boolean): void {
    this.roomLocked = locked
  }

  public isRoomLocked(): boolean {
    return this.roomLocked
  }

  public hasKnownViewer(enrollment: string): boolean {
    return this.knownViewers.has(enrollment)
  }

  public isViewerKicked(enrollment: string): boolean {
    return this.kickedEnrollments.has(enrollment)
  }

  public onHostStartStream(socketId: string, payload: HostStartStreamPayload): void {
    const now = Date.now()
    this.currentHostId = socketId
    this.activeViewers.delete(socketId)
    this.adminSockets.delete(socketId)
    this.roomPassword = payload.password || ''
    if (payload.config?.roomMode) {
      this.roomMode = payload.config.roomMode
    }
    this.roomState.isStreaming = true
    this.roomState.config = payload.config || null
    this.streamStartTime = now
    this.enrollmentMetrics.clear()

    // Preserva alunos que já estavam na sala aguardando a transmissão iniciar,
    // zerando métricas para contar exatamente a partir do streamStartedAt.
    for (const enrollment of Array.from(this.knownViewers.keys())) {
      if (!this.hasActiveSocket(enrollment)) {
        this.knownViewers.delete(enrollment)
        this.reconnectCounts.delete(enrollment)
        this.disconnectedEnrollments.delete(enrollment)
        this.kickedEnrollments.delete(enrollment)
        this.raisedHands.delete(enrollment)
        continue
      }

      const isViewing = this.isEnrollmentViewing(enrollment)
      this.reconnectCounts.set(enrollment, 0)
      this.enrollmentMetrics.set(enrollment, {
        firstJoinedAt: now,
        lastLeftAt: null,
        totalFocusTimeMs: 0,
        focusStartedAt: isViewing ? now : null,
        focusLossCount: 0,
        awayTimeMs: 0,
        awayStartedAt: isViewing ? null : now,
        interactionsCount: 0,
      })
    }
  }

  public onHostStopStream(socketId: string): { report: StreamReport | null } | false {
    if (!this.isHostSocket(socketId)) return false
    const report = this.generateReport()
    this.resetRoom()
    return { report }
  }

  public onSocketDisconnect(socketId: string): void {
    const now = Date.now()
    const enrollment = this.socketToEnrollment.get(socketId)
    this.activeViewers.delete(socketId)
    this.connectedSockets.delete(socketId)
    this.socketToEnrollment.delete(socketId)
    this.adminSockets.delete(socketId)

    if (enrollment) {
      this.syncEnrollmentState(enrollment, now, false)
      if (!this.hasActiveSocket(enrollment)) {
        this.disconnectedEnrollments.add(enrollment)
      }
    }

    if (this.currentHostId === socketId) {
      this.resetRoom()
    }
  }

  public registerViewerIdentity(socketId: string, enrollment: string, name: string): void {
    if (this.isHostSocket(socketId)) return

    const now = Date.now()
    const previousEnrollment = this.socketToEnrollment.get(socketId)
    if (previousEnrollment && previousEnrollment !== enrollment) {
      this.activeViewers.delete(socketId)
      this.socketToEnrollment.delete(socketId)
      this.syncEnrollmentState(previousEnrollment, now, false)
      if (!this.hasActiveSocket(previousEnrollment)) {
        this.disconnectedEnrollments.add(previousEnrollment)
      }
    }

    const isKnown = this.knownViewers.has(enrollment)
    const wasOnline = this.hasActiveSocket(enrollment)

    // Incrementa apenas quando um aluno já conhecido volta após ter ficado sem nenhum socket ativo.
    if (isKnown && !wasOnline) {
      this.reconnectCounts.set(enrollment, (this.reconnectCounts.get(enrollment) ?? 0) + 1)
    }

    this.disconnectedEnrollments.delete(enrollment)
    this.kickedEnrollments.delete(enrollment)
    this.socketToEnrollment.set(socketId, enrollment)
    this.connectedSockets.add(socketId)
    this.knownViewers.set(enrollment, { enrollment, name })

    this.getOrCreateMetrics(enrollment, now)
    this.syncEnrollmentState(enrollment, now, false)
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

  private isEnrollmentViewing(enrollment: string): boolean {
    for (const [socketId, mappedEnrollment] of this.socketToEnrollment.entries()) {
      if (
        mappedEnrollment === enrollment &&
        this.connectedSockets.has(socketId) &&
        this.activeViewers.has(socketId)
      ) {
        return true
      }
    }
    return false
  }

  private getOrCreateMetrics(enrollment: string, now: number): EnrollmentMetrics {
    let metrics = this.enrollmentMetrics.get(enrollment)
    if (!metrics) {
      metrics = {
        firstJoinedAt: now,
        lastLeftAt: null,
        totalFocusTimeMs: 0,
        focusStartedAt: null,
        focusLossCount: 0,
        awayTimeMs: 0,
        awayStartedAt: null,
        interactionsCount: 0,
      }
      this.enrollmentMetrics.set(enrollment, metrics)
    }
    return metrics
  }

  /**
   * Sincroniza os cronômetros de foco/ausência por matrícula, garantindo que
   * múltiplas abas simultâneas do mesmo aluno nunca dupliquem o tempo assistido.
   */
  private syncEnrollmentState(enrollment: string, now: number, countFocusLoss: boolean): void {
    const metrics = this.enrollmentMetrics.get(enrollment)
    if (!metrics) return

    const isOnline = this.hasActiveSocket(enrollment)
    const isViewing = isOnline && this.isEnrollmentViewing(enrollment)

    if (isOnline && isViewing) {
      metrics.lastLeftAt = null
      if (metrics.awayStartedAt !== null) {
        metrics.awayTimeMs += Math.max(0, now - metrics.awayStartedAt)
        metrics.awayStartedAt = null
      }
      if (metrics.focusStartedAt === null) {
        metrics.focusStartedAt = now
      }
      return
    }

    if (isOnline && !isViewing) {
      metrics.lastLeftAt = null
      if (metrics.focusStartedAt !== null) {
        metrics.totalFocusTimeMs += Math.max(0, now - metrics.focusStartedAt)
        metrics.focusStartedAt = null
        if (countFocusLoss) {
          metrics.focusLossCount += 1
        }
      }
      if (metrics.awayStartedAt === null) {
        metrics.awayStartedAt = now
      }
      return
    }

    if (metrics.focusStartedAt !== null) {
      metrics.totalFocusTimeMs += Math.max(0, now - metrics.focusStartedAt)
      metrics.focusStartedAt = null
    }
    if (metrics.awayStartedAt !== null) {
      metrics.awayTimeMs += Math.max(0, now - metrics.awayStartedAt)
      metrics.awayStartedAt = null
    }
    if (metrics.lastLeftAt === null) {
      metrics.lastLeftAt = now
    }
  }

  public isViewerAuthorized(payload: ViewerJoinPayload): boolean {
    if (!this.roomState.config?.hasPassword) return true
    return payload.password === this.roomPassword
  }

  public setViewerVisibility(socketId: string, isVisible: boolean): void {
    if (this.isHostSocket(socketId)) return
    const enrollment = this.socketToEnrollment.get(socketId)
    if (!enrollment) return

    const now = Date.now()
    this.getOrCreateMetrics(enrollment, now)

    if (isVisible) {
      this.activeViewers.add(socketId)
    } else {
      this.activeViewers.delete(socketId)
    }

    this.syncEnrollmentState(enrollment, now, !isVisible)
  }

  public recordInteraction(enrollment: string): void {
    if (!enrollment) return
    const metrics = this.enrollmentMetrics.get(enrollment)
    if (!metrics) return
    metrics.interactionsCount += 1
  }

  /**
   * Remove todos os sockets ativos de uma matrícula e fecha suas métricas em aberto,
   * mantendo o registro em knownViewers para constar no relatório final da aula.
   */
  public kickViewer(enrollment: string): string[] {
    if (!enrollment) return []

    const now = Date.now()
    const socketIds: string[] = []
    for (const [socketId, mappedEnrollment] of this.socketToEnrollment.entries()) {
      if (mappedEnrollment === enrollment) {
        socketIds.push(socketId)
      }
    }

    for (const socketId of socketIds) {
      this.activeViewers.delete(socketId)
      this.connectedSockets.delete(socketId)
      this.socketToEnrollment.delete(socketId)
      this.adminSockets.delete(socketId)
    }

    this.raisedHands.delete(enrollment)

    if (this.knownViewers.has(enrollment)) {
      this.disconnectedEnrollments.add(enrollment)
      this.kickedEnrollments.add(enrollment)
      this.syncEnrollmentState(enrollment, now, false)
    }

    return socketIds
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
    const now = Date.now()
    const elapsedStreamMs =
      this.streamStartTime !== null ? Math.max(1, now - this.streamStartTime) : 0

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

      const metrics = this.enrollmentMetrics.get(enrollment)
      const activeFocusDelta =
        metrics?.focusStartedAt !== null && metrics?.focusStartedAt !== undefined
          ? Math.max(0, now - metrics.focusStartedAt)
          : 0
      const activeAwayDelta =
        metrics?.awayStartedAt !== null && metrics?.awayStartedAt !== undefined
          ? Math.max(0, now - metrics.awayStartedAt)
          : 0

      const totalFocusTimeMs = (metrics?.totalFocusTimeMs ?? 0) + activeFocusDelta
      const awayTimeMs = (metrics?.awayTimeMs ?? 0) + activeAwayDelta
      const watchPercentage =
        this.streamStartTime !== null
          ? Math.min(100, Math.round((totalFocusTimeMs / elapsedStreamMs) * 100))
          : 0

      presences.push({
        ...(activeSocketId ? { socketId: activeSocketId } : {}),
        enrollment,
        name: identity.name,
        isViewing,
        isOnline,
        handRaisedAt: this.raisedHands.get(enrollment) ?? null,
        reconnectCount: this.reconnectCounts.get(enrollment) ?? 0,
        firstJoinedAt: metrics?.firstJoinedAt ?? now,
        lastLeftAt: metrics?.lastLeftAt ?? null,
        totalFocusTimeMs,
        watchPercentage,
        focusLossCount: metrics?.focusLossCount ?? 0,
        awayTimeMs,
        interactionsCount: metrics?.interactionsCount ?? 0,
      })
    }

    presences.sort((a, b) => {
      const focusDiff = (b.totalFocusTimeMs ?? 0) - (a.totalFocusTimeMs ?? 0)
      if (focusDiff !== 0) return focusDiff

      const pctDiff = (b.watchPercentage ?? 0) - (a.watchPercentage ?? 0)
      if (pctDiff !== 0) return pctDiff

      return a.name.localeCompare(b.name, 'pt-BR')
    })

    return presences
  }

  public buildPublicState(): RoomPublicState {
    const viewers = this.buildViewerPresenceList()
    const connectedCount = viewers.filter((v) => v.isOnline).length
    const activeViewersCount = viewers.filter((v) => v.isViewing).length
    const attentionRate =
      connectedCount > 0 ? Math.round((activeViewersCount / connectedCount) * 100) : 0
    const pinnedMessage =
      this.pinnedMessageId !== null
        ? this.messages.find((msg) => msg.id === this.pinnedMessageId) ?? null
        : null

    return {
      isStreaming: this.roomState.isStreaming,
      connectedCount,
      activeViewersCount,
      totalUniqueCount: viewers.length,
      attentionRate,
      roomLocked: this.roomLocked,
      streamStartedAt: this.streamStartTime,
      roomMode: this.roomMode,
      chatMode: this.chatMode,
      chatPaused: this.chatPaused,
      filesEnabled: this.filesEnabled,
      studentUploadsEnabled: this.studentUploadsEnabled,
      maxUploadSizeMb: this.maxUploadSizeMb,
      pinnedMessage,
      config: this.roomState.config,
      hostId: this.currentHostId,
      viewers,
    }
  }

  private generateReport(): StreamReport | null {
    if (this.streamStartTime === null) return null

    const startedAt = this.streamStartTime
    const endedAt = Date.now()
    const durationMs = Math.max(0, endedAt - startedAt)
    const durationDivisor = Math.max(1, durationMs)

    // Consolidar intervalos ativos de foco e ausência até o encerramento da transmissão
    for (const metrics of this.enrollmentMetrics.values()) {
      if (metrics.focusStartedAt !== null) {
        metrics.totalFocusTimeMs += Math.max(0, endedAt - metrics.focusStartedAt)
        metrics.focusStartedAt = null
      }
      if (metrics.awayStartedAt !== null) {
        metrics.awayTimeMs += Math.max(0, endedAt - metrics.awayStartedAt)
        metrics.awayStartedAt = null
      }
    }

    const viewersReport: StreamReportViewer[] = Array.from(this.knownViewers.values())
      .map((identity) => {
        const metrics = this.enrollmentMetrics.get(identity.enrollment)
        const totalTimeMs = metrics?.totalFocusTimeMs ?? 0
        const awayTimeMs = metrics?.awayTimeMs ?? 0
        const watchPercentage = Math.min(100, Math.round((totalTimeMs / durationDivisor) * 100))

        return {
          enrollment: identity.enrollment,
          name: identity.name,
          firstJoinedAt: metrics?.firstJoinedAt ?? startedAt,
          lastLeftAt: metrics?.lastLeftAt ?? null,
          totalTimeMs,
          watchPercentage,
          focusLossCount: metrics?.focusLossCount ?? 0,
          awayTimeMs,
          reconnectCount: this.reconnectCounts.get(identity.enrollment) ?? 0,
          interactionsCount: metrics?.interactionsCount ?? 0,
        }
      })
      .sort((a, b) => {
        const timeDiff = b.totalTimeMs - a.totalTimeMs
        if (timeDiff !== 0) return timeDiff

        const pctDiff = b.watchPercentage - a.watchPercentage
        if (pctDiff !== 0) return pctDiff

        return a.name.localeCompare(b.name, 'pt-BR')
      })

    let totalAllTime = 0
    let totalAwayTime = 0
    for (const viewer of viewersReport) {
      totalAllTime += viewer.totalTimeMs
      totalAwayTime += viewer.awayTimeMs
    }

    const totalUniqueCount = viewersReport.length
    const averageTimeMs = totalUniqueCount > 0 ? Math.round(totalAllTime / totalUniqueCount) : 0
    const totalPresenceMs = totalAllTime + totalAwayTime
    const attentionRate =
      totalPresenceMs > 0 ? Math.min(100, Math.round((totalAllTime / totalPresenceMs) * 100)) : 0

    return {
      startedAt,
      endedAt,
      durationMs,
      averageTimeMs,
      attentionRate,
      totalUniqueCount,
      roomMode: this.roomMode,
      minViewer: viewersReport[totalUniqueCount - 1] ?? null,
      maxViewer: viewersReport[0] ?? null,
      viewers: viewersReport,
    }
  }

  private resetRoom(): void {
    this.currentHostId = null
    this.roomPassword = ''
    this.roomLocked = false
    this.adminToken = Math.random().toString(36).substring(2, 15).toUpperCase()
    this.roomState.isStreaming = false
    this.roomState.config = null
    this.activeViewers.clear()
    this.connectedSockets.clear()
    this.socketToEnrollment.clear()
    this.knownViewers.clear()
    this.reconnectCounts.clear()
    this.disconnectedEnrollments.clear()
    this.kickedEnrollments.clear()
    this.raisedHands.clear()
    this.messages = []
    this.pinnedMessageId = null
    this.adminSockets.clear()
    this.chatPaused = false
    this.studentUploadsEnabled = false
    this.studentUploads = []
    this.uploadCountByEnrollment.clear()
    this.enrollmentMetrics.clear()
    this.streamStartTime = null
  }

  public getAdminToken(): string {
    return this.adminToken
  }
}
