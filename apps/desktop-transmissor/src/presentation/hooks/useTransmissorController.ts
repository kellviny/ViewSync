import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { DesktopSource } from '../../domain/models/DesktopSource'
import type { RoomState } from '../../domain/models/RoomState'
import type { AppMode } from '../../domain/models/StreamConfig'
import { refreshSources } from '../../application/usecases/RefreshSources'
import { startStream } from '../../application/usecases/StartStream'
import { stopStream } from '../../application/usecases/StopStream'
import { switchSource } from '../../application/usecases/SwitchSource'
import { createDesktopTransmissorCompositionRoot } from '../../app/compositionRoot'
import type { ScreenAccessStatus, UpdateStatusPayload } from '../../infrastructure/types/window'
import type { StreamReport } from '../components/ReportModal'

const HOST_MODE_STORAGE_KEY = 'vs_host_app_mode'
const DEFAULT_RELEASE_URL = 'https://github.com/kellviny/ViewSync/releases/latest'

const DEFAULT_UPDATE_STATUS: UpdateStatusPayload = {
  state: 'idle',
  currentVersion: '1.1.4',
  isPortable: false,
  canAutoInstall: false,
  releaseUrl: DEFAULT_RELEASE_URL,
}

const readPersistedAppMode = (): AppMode => {
  try {
    const saved = localStorage.getItem(HOST_MODE_STORAGE_KEY)
    if (saved === 'institutional' || saved === 'normal') return saved
  } catch {}
  return 'normal'
}

export type CopyTarget = 'mdns' | 'ip' | 'admin' | null

export const useTransmissorController = () => {
  const deps = useMemo(() => createDesktopTransmissorCompositionRoot(), [])

  const initialPort =
    (typeof window !== 'undefined' && window.mirrorAPI?.signalingPort) || 3000

  const [sources, setSources] = useState<DesktopSource[]>([])
  const [selectedSource, setSelectedSource] = useState<string | null>(null)
  const [isStreaming, setIsStreaming] = useState(false)
  const [appMode, setAppModeState] = useState<AppMode>(readPersistedAppMode)
  const [password, setPassword] = useState('')
  const [fps, setFps] = useState(30)
  const [serverIp, setServerIp] = useState('Carregando...')
  const [serverPort, setServerPort] = useState<number>(initialPort)
  const [serverHostname, setServerHostname] = useState('viewsync.local')
  const [mdnsActive, setMdnsActive] = useState(true)
  const [networkName, setNetworkName] = useState('Detectando...')
  const [networkInterfaces, setNetworkInterfaces] = useState<{ name: string; ip: string }[]>([])
  const [localStream, setLocalStream] = useState<MediaStream | null>(null)
  const [roomState, setRoomState] = useState<RoomState>({
    connectedCount: 0,
    activeViewersCount: 0,
    viewers: [],
  })
  const [isConnected, setIsConnected] = useState(false)
  const [copied, setCopied] = useState(false)
  const [copiedTarget, setCopiedTarget] = useState<CopyTarget>(null)
  const [isStarting, setIsStarting] = useState(false)
  const [streamError, setStreamError] = useState<string | null>(null)
  const [adminToken, setAdminToken] = useState<string | null>(null)
  const [streamReport, setStreamReport] = useState<StreamReport | null>(null)
  const [screenAccess, setScreenAccess] = useState<ScreenAccessStatus>('granted')
  const [updateStatus, setUpdateStatus] = useState<UpdateStatusPayload>(DEFAULT_UPDATE_STATUS)
  const [statusAnnouncement, setStatusAnnouncement] = useState('')

  const videoRef = useRef<HTMLVideoElement>(null)
  const isStartingRef = useRef(false)
  const privacyTrackRef = useRef<MediaStreamTrack | null>(null)
  const appModeRef = useRef<AppMode>(appMode)
  const copyTimerRef = useRef<number | undefined>(undefined)
  const announceTimerRef = useRef<number | undefined>(undefined)

  const ipUrl = `http://${serverIp}:${serverPort}`
  const mdnsUrl = `http://${serverHostname}:${serverPort}`

  const announce = useCallback((message: string) => {
    if (announceTimerRef.current !== undefined) {
      window.clearTimeout(announceTimerRef.current)
    }
    setStatusAnnouncement(message)
    announceTimerRef.current = window.setTimeout(() => {
      setStatusAnnouncement('')
    }, 4000)
  }, [])

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== undefined) window.clearTimeout(copyTimerRef.current)
      if (announceTimerRef.current !== undefined) window.clearTimeout(announceTimerRef.current)
    }
  }, [])

  // Auto-Updater lifecycle subscription
  useEffect(() => {
    const api = window.mirrorAPI
    if (!api) return

    let active = true
    void api
      .getUpdateStatus?.()
      .then((initial) => {
        if (active && initial) setUpdateStatus(initial)
      })
      .catch(() => {})

    const unsub = api.onUpdateStatus?.((next) => {
      if (!active || !next) return
      setUpdateStatus(next)
      if (next.state === 'available') {
        announce(
          next.availableVersion
            ? `Nova versão ${next.availableVersion} disponível.`
            : 'Nova atualização disponível.',
        )
      } else if (next.state === 'downloaded') {
        announce('Atualização concluída e pronta para reiniciar.')
      } else if (next.state === 'error' && next.message) {
        announce(next.message)
      }
    })

    return () => {
      active = false
      unsub?.()
    }
  }, [announce])

  useEffect(() => {
    if (videoRef.current && localStream) {
      videoRef.current.srcObject = localStream
      videoRef.current.play().catch(() => {})
    }
  }, [localStream, isStreaming])

  const doRefreshSources = async () => {
    try {
      const next = await refreshSources({ desktopSources: deps.desktopSources })
      const safeSources = next || []
      setSources(safeSources)
      setSelectedSource((current) => {
        if (current && safeSources.some((s) => s.id === current)) return current
        return safeSources.length > 0 ? safeSources[0].id : null
      })
    } catch {}
  }

  useEffect(() => {
    const unsubConnect = deps.signaling.onConnectChange((connected) => {
      setIsConnected(connected)
      if (connected) {
        deps.signaling.hostSetMode(appModeRef.current)
        deps.signaling.requestServerInfo?.()
      }
    })
    const unsubServerInfo = deps.signaling.onServerInfo((info) => {
      setServerIp(info.ip)
      setServerPort(info.port)
      if (info.hostname) setServerHostname(info.hostname)
      if (typeof info.mdnsActive === 'boolean') setMdnsActive(info.mdnsActive)
      setNetworkName(info.network || 'Rede Local')
      setNetworkInterfaces(info.interfaces || [])
      if (info.adminToken) setAdminToken(info.adminToken)
    })

    const unsubRoomState = deps.signaling.onRoomState(setRoomState)
    let unsubReport: (() => void) | undefined
    if (deps.signaling.onStreamReport) {
      unsubReport = deps.signaling.onStreamReport((report: unknown) => {
        setStreamReport(report as StreamReport)
      })
    }

    // A lista de fontes só é consultada com permissão concedida: no macOS cada
    // consulta sem permissão faz o alerta de Gravação de Tela reaparecer.
    let sourceInterval: number | undefined

    const startSourcePolling = () => {
      if (sourceInterval !== undefined) return
      void doRefreshSources()
      sourceInterval = window.setInterval(() => {
        if (!isStreaming && !isStartingRef.current) {
          void doRefreshSources()
        }
      }, 5000)
    }

    void (async () => {
      const status = (await window.mirrorAPI?.getScreenAccessStatus?.()) ?? 'granted'
      setScreenAccess(status)
      if (status === 'granted') startSourcePolling()
    })()

    return () => {
      unsubConnect()
      unsubServerInfo()
      unsubRoomState()
      if (unsubReport) unsubReport()
      deps.signaling.dispose()
      if (sourceInterval !== undefined) window.clearInterval(sourceInterval)
    }
  }, [deps, isStreaming])

  useEffect(() => {
    if (isStreaming && selectedSource && !isStartingRef.current) {
      switchSource({
        screenCapture: deps.screenCapture,
        producer: deps.producer,
        params: { sourceId: selectedSource, fps },
        localStream,
      })
        .then((stream) => setLocalStream(stream))
        .catch(() => {})
    }
  }, [selectedSource])

  const requestScreenAccess = async (openSettings: boolean) => {
    const status = (await window.mirrorAPI?.requestScreenAccess?.(openSettings)) ?? 'granted'
    setScreenAccess(status)
    if (status === 'granted') void doRefreshSources()
    return status
  }

  /**
   * Substitui o vídeo enviado aos alunos por uma tela de espera enquanto o QR
   * administrativo está visível na tela do apresentador.
   */
  const setPrivacyShield = useCallback(
    async (enabled: boolean) => {
      void window.mirrorAPI?.setContentProtection?.(enabled)?.catch(() => {})

      if (!isStreaming) return

      try {
        if (enabled) {
          if (privacyTrackRef.current) return

          const canvas = document.createElement('canvas')
          canvas.width = 1280
          canvas.height = 720
          const ctx = canvas.getContext('2d')
          if (ctx) {
            ctx.fillStyle = '#131314'
            ctx.fillRect(0, 0, canvas.width, canvas.height)
            ctx.fillStyle = '#e3e3e3'
            ctx.font = '600 44px Inter, system-ui, sans-serif'
            ctx.textAlign = 'center'
            ctx.fillText('Apresentação em pausa', canvas.width / 2, canvas.height / 2 - 12)
            ctx.fillStyle = '#c4c7c5'
            ctx.font = '400 26px Inter, system-ui, sans-serif'
            ctx.fillText(
              'Aguarde o professor retomar a tela',
              canvas.width / 2,
              canvas.height / 2 + 44,
            )
          }

          const track = canvas.captureStream(1).getVideoTracks()[0]
          if (!track) return

          privacyTrackRef.current = track
          await deps.producer.replaceTrack(track)
          return
        }

        const realTrack = localStream?.getVideoTracks()[0]
        if (realTrack) await deps.producer.replaceTrack(realTrack)

        privacyTrackRef.current?.stop()
        privacyTrackRef.current = null
      } catch {
        // Falha ao blindar não pode derrubar a transmissão.
      }
    },
    [deps.producer, isStreaming, localStream],
  )

  const restartApp = () => {
    void window.mirrorAPI?.restartApp?.()
  }

  const setAppMode = (mode: AppMode) => {
    appModeRef.current = mode
    setAppModeState(mode)
    try {
      localStorage.setItem(HOST_MODE_STORAGE_KEY, mode)
    } catch {}
    deps.signaling.hostSetMode(mode)
  }

  const copyText = useCallback(
    async (text: string, target: CopyTarget = 'ip', label = 'Endereço da sala') => {
      try {
        await deps.clipboard.copy(text)
        setCopied(true)
        setCopiedTarget(target)
        announce(`${label} copiado para a área de transferência.`)

        if (copyTimerRef.current !== undefined) {
          window.clearTimeout(copyTimerRef.current)
        }
        copyTimerRef.current = window.setTimeout(() => {
          setCopied(false)
          setCopiedTarget(null)
        }, 2000)
      } catch {}
    },
    [announce, deps.clipboard],
  )

  const copyUrl = useCallback(
    async (targetUrl?: string, target: CopyTarget = 'ip') => {
      const valueToCopy = targetUrl || ipUrl
      const label =
        target === 'mdns'
          ? 'Domínio amigável viewsync.local'
          : target === 'admin'
            ? 'Link do painel do professor'
            : 'Endereço IP direto'
      await copyText(valueToCopy, target, label)
    },
    [copyText, ipUrl],
  )

  const checkForUpdates = useCallback(async () => {
    const api = window.mirrorAPI
    if (!api?.checkForUpdates) return
    try {
      const next = await api.checkForUpdates()
      if (next) {
        setUpdateStatus(next)
        if (next.state === 'not-available') {
          announce(`ViewSync v${next.currentVersion} já está na versão mais recente.`)
        } else if (next.state === 'dev' && next.message) {
          announce(next.message)
        }
      }
    } catch {}
  }, [announce])

  const downloadUpdate = useCallback(async () => {
    const api = window.mirrorAPI
    if (!api?.downloadUpdate) {
      void api?.openExternalUrl?.(updateStatus.releaseUrl || DEFAULT_RELEASE_URL)
      return
    }
    try {
      const next = await api.downloadUpdate()
      if (next) setUpdateStatus(next)
    } catch {}
  }, [updateStatus.releaseUrl])

  const quitAndInstallUpdate = useCallback(async () => {
    try {
      await window.mirrorAPI?.quitAndInstallUpdate?.()
    } catch {}
  }, [])

  const openExternalUrl = useCallback(async (url: string) => {
    try {
      await window.mirrorAPI?.openExternalUrl?.(url)
    } catch {}
  }, [])

  const onStartStream = async () => {
    if (!selectedSource || isStartingRef.current) return

    isStartingRef.current = true
    setIsStarting(true)
    setStreamError(null)

    try {
      const effectivePassword = password.trim()
      const { stream, adminToken: nextAdminToken } = await startStream({
        signaling: deps.signaling,
        screenCapture: deps.screenCapture,
        producer: deps.producer,
        params: { sourceId: selectedSource, fps, password: effectivePassword, appMode },
      })

      setLocalStream(stream)
      setAdminToken(nextAdminToken)
      setIsStreaming(true)
      announce('Apresentação iniciada ao vivo.')
    } catch {
      const msg = 'Não foi possível iniciar a captura de tela. Verifique as permissões do sistema.'
      setStreamError(msg)
      announce(msg)
    } finally {
      isStartingRef.current = false
      setIsStarting(false)
    }
  }

  const onStopStream = () => {
    privacyTrackRef.current?.stop()
    privacyTrackRef.current = null
    void window.mirrorAPI?.setContentProtection?.(false)?.catch(() => {})

    stopStream({ signaling: deps.signaling, producer: deps.producer, localStream })
    setLocalStream(null)
    setIsStreaming(false)
    deps.signaling.requestServerInfo?.()
    announce('Apresentação encerrada.')
  }

  const onSetNetwork = (ip: string, network: string) => {
    deps.signaling.hostSetNetwork?.(ip, network)
  }

  return {
    appMode,
    setAppMode,
    copied,
    copiedTarget,
    copyText,
    copyUrl,
    statusAnnouncement,
    streamError,
    setStreamError,
    updateStatus,
    checkForUpdates,
    downloadUpdate,
    quitAndInstallUpdate,
    openExternalUrl,
    fps,
    ipUrl,
    mdnsUrl,
    mdnsActive,
    isConnected,
    isStarting,
    isStreaming,
    localStream,
    networkName,
    networkInterfaces,
    adminToken,
    streamReport,
    setStreamReport,
    onStartStream,
    onStopStream,
    setPrivacyShield,
    onSetNetwork,
    password,
    roomState,
    screenAccess,
    requestScreenAccess,
    restartApp,
    selectedSource,
    serverHostname,
    serverIp,
    serverPort,
    setFps,
    setPassword,
    setSelectedSource,
    sources,
    videoRef,
  }
}
