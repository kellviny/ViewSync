import { io, type Socket } from 'socket.io-client'
import type { SignalingPort, WebRtcTransportDirection } from '../../application/ports/SignalingPort'
import type { RoomState } from '../../domain/models/RoomState'
import type { ServerInfo } from '../../domain/models/ServerInfo'
import type { RoomMode, StreamConfig } from '../../domain/models/StreamConfig'

export type SocketIoSignalingOptions = {
  fallbackUrls?: string[]
  resolveUrl?: () => Promise<string | null | undefined>
}

const CONNECT_TIMEOUT_MS = 2000
const RETRY_DELAY_MS = 300
const SERVER_INFO_VERIFY_TIMEOUT_MS = 1500

const buildCandidateUrls = (
  primaryUrl: string,
  resolvedUrl: string | null | undefined,
  fallbackUrls: string[]
): string[] => {
  const seen = new Set<string>()
  const result: string[] = []

  for (const raw of [resolvedUrl, primaryUrl, ...fallbackUrls]) {
    const trimmed = raw?.trim()
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    result.push(trimmed)
  }

  return result
}

export const createSocketIoSignalingClient = (
  url: string,
  options?: SocketIoSignalingOptions
): SignalingPort => {
  let socket: Socket | null = null
  let activeTargetUrl = url
  let lastResolvedUrl: string | undefined
  let currentCandidateIndex = 0
  let candidates = buildCandidateUrls(url, undefined, options?.fallbackUrls ?? [])
  let retryTimer: ReturnType<typeof setTimeout> | null = null
  let verifyTimer: ReturnType<typeof setTimeout> | null = null

  const connectChangeListeners = new Set<(connected: boolean) => void>()
  const serverInfoListeners = new Set<(info: ServerInfo) => void>()
  const roomStateListeners = new Set<(state: RoomState) => void>()
  const streamReportListeners = new Set<(report: unknown) => void>()

  const clearTimers = () => {
    if (retryTimer !== null) {
      clearTimeout(retryTimer)
      retryTimer = null
    }
    if (verifyTimer !== null) {
      clearTimeout(verifyTimer)
      verifyTimer = null
    }
  }

  const readResolvedUrl = async (): Promise<string | undefined> => {
    try {
      const resolved = await options?.resolveUrl?.()
      const trimmed = resolved?.trim()
      return trimmed || undefined
    } catch {
      return undefined
    }
  }

  const scheduleNextAttempt = (resetToPreferred: boolean) => {
    if (retryTimer !== null) return
    retryTimer = setTimeout(() => {
      retryTimer = null
      void attemptReconnect(resetToPreferred)
    }, RETRY_DELAY_MS)
  }

  const connectTo = (targetUrl: string) => {
    clearTimers()

    if (socket) {
      socket.removeAllListeners()
      socket.disconnect()
      socket = null
    }

    activeTargetUrl = targetUrl
    const nextSocket: Socket = io(targetUrl, {
      reconnection: false,
      timeout: CONNECT_TIMEOUT_MS,
    })
    socket = nextSocket

    let attemptFinished = false
    let receivedServerInfo = false

    nextSocket.on('server:info', (info: ServerInfo) => {
      receivedServerInfo = true
      if (verifyTimer !== null) {
        clearTimeout(verifyTimer)
        verifyTimer = null
      }
      serverInfoListeners.forEach((cb) => cb(info))
    })

    nextSocket.on('room:state_update', (state: RoomState) => {
      roomStateListeners.forEach((cb) => cb(state))
    })

    nextSocket.on('host:stream_report', (report: unknown) => {
      streamReportListeners.forEach((cb) => cb(report))
    })

    nextSocket.on('connect', () => {
      connectChangeListeners.forEach((cb) => cb(true))

      if (options?.resolveUrl && candidates.length > 1 && !receivedServerInfo) {
        verifyTimer = setTimeout(() => {
          verifyTimer = null
          if (receivedServerInfo || attemptFinished) return

          void (async () => {
            const resolved = await readResolvedUrl()
            if (resolved && resolved !== activeTargetUrl && !attemptFinished) {
              attemptFinished = true
              lastResolvedUrl = resolved
              candidates = buildCandidateUrls(url, resolved, options?.fallbackUrls ?? [])
              currentCandidateIndex = 0
              connectChangeListeners.forEach((cb) => cb(false))
              connectTo(candidates[0])
            }
          })()
        }, SERVER_INFO_VERIFY_TIMEOUT_MS)
      }
    })

    nextSocket.on('disconnect', () => {
      if (attemptFinished) return
      attemptFinished = true
      clearTimers()
      connectChangeListeners.forEach((cb) => cb(false))
      scheduleNextAttempt(true)
    })

    nextSocket.on('connect_error', () => {
      if (attemptFinished) return
      attemptFinished = true
      clearTimers()
      scheduleNextAttempt(false)
    })
  }

  const attemptReconnect = async (resetToPreferred: boolean) => {
    const resolved = await readResolvedUrl()
    candidates = buildCandidateUrls(url, resolved, options?.fallbackUrls ?? [])

    if (resolved && resolved !== lastResolvedUrl) {
      lastResolvedUrl = resolved
      currentCandidateIndex = 0
    } else if (resetToPreferred) {
      currentCandidateIndex = 0
    } else {
      currentCandidateIndex = (currentCandidateIndex + 1) % candidates.length
    }

    connectTo(candidates[currentCandidateIndex])
  }

  const initPromise = (async () => {
    const resolved = await readResolvedUrl()
    lastResolvedUrl = resolved
    candidates = buildCandidateUrls(url, resolved, options?.fallbackUrls ?? [])
    currentCandidateIndex = 0
    connectTo(candidates[0])
  })()

  const onConnectChange: SignalingPort['onConnectChange'] = (cb) => {
    connectChangeListeners.add(cb)
    if (socket?.connected) cb(true)
    return () => {
      connectChangeListeners.delete(cb)
    }
  }

  const onServerInfo: SignalingPort['onServerInfo'] = (cb) => {
    serverInfoListeners.add(cb)
    return () => {
      serverInfoListeners.delete(cb)
    }
  }

  const onRoomState: SignalingPort['onRoomState'] = (cb) => {
    roomStateListeners.add(cb)
    return () => {
      roomStateListeners.delete(cb)
    }
  }

  const getRouterRtpCapabilities: SignalingPort['getRouterRtpCapabilities'] = async () => {
    await initPromise
    return new Promise((resolve) => {
      socket?.emit('mediasoup:getRouterRtpCapabilities', resolve)
    })
  }

  const createWebRtcTransport: SignalingPort['createWebRtcTransport'] = async (
    direction: WebRtcTransportDirection
  ) => {
    await initPromise
    return new Promise((resolve) => {
      socket?.emit('mediasoup:createWebRtcTransport', { direction }, resolve)
    })
  }

  const connectWebRtcTransport: SignalingPort['connectWebRtcTransport'] = async (
    transportId,
    dtlsParameters
  ) => {
    await initPromise
    return new Promise<void>((resolve) => {
      socket?.emit('mediasoup:connectWebRtcTransport', { transportId, dtlsParameters }, () => resolve())
    })
  }

  const produce: SignalingPort['produce'] = async (transportId, kind, rtpParameters) => {
    await initPromise
    return new Promise((resolve) => {
      socket?.emit('mediasoup:produce', { transportId, kind, rtpParameters }, resolve)
    })
  }

  const hostStartStream: SignalingPort['hostStartStream'] = async (config: StreamConfig, password: string) => {
    await initPromise
    return new Promise((resolve) => {
      socket?.emit('host:start_stream', { config, password }, resolve)
    })
  }

  const hostStopStream: SignalingPort['hostStopStream'] = () => {
    socket?.emit('host:stop_stream')
  }

  const requestServerInfo: SignalingPort['requestServerInfo'] = () => {
    socket?.emit('host:request_info')
  }

  const hostSetRoomMode: SignalingPort['hostSetRoomMode'] = (roomMode: RoomMode) => {
    socket?.emit('host:set_room_mode', roomMode)
  }

  const hostSetNetwork: SignalingPort['hostSetNetwork'] = (ip, network) => {
    socket?.emit('host:set_network', { ip, network })
  }

  const onStreamReport: SignalingPort['onStreamReport'] = (cb) => {
    streamReportListeners.add(cb)
    return () => {
      streamReportListeners.delete(cb)
    }
  }

  const dispose: SignalingPort['dispose'] = () => {
    connectChangeListeners.clear()
    serverInfoListeners.clear()
    roomStateListeners.clear()
    streamReportListeners.clear()
  }

  return {
    onConnectChange,
    onServerInfo,
    onRoomState,
    getRouterRtpCapabilities,
    createWebRtcTransport,
    connectWebRtcTransport,
    produce,
    hostStartStream,
    hostStopStream,
    requestServerInfo,
    hostSetRoomMode,
    hostSetNetwork,
    onStreamReport,
    dispose,
  }
}

