'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createViewerCompositionRoot } from '../../application/compositionRoot'
import type { RoomMode, RoomState } from '../../domain/models/RoomState'

const ENROLLMENT_PATTERN = /^(\d{4})(\d{3})([A-Z]{4})(\d{4})$/
const SUSPICIOUS_NAME_PATTERN = /\b(teste|test|asdf|qwerty|admin|usuario|nome|zoado)\b/i

const validateEnrollment = (input: string): string | null => {
  const value = input.trim().toUpperCase()
  const match = value.match(ENROLLMENT_PATTERN)

  if (!match) {
    return 'Matrícula inválida. Use o padrão AAAA999LLLL9999'
  }

  const enrollmentYear = Number(match[1])
  const currentYear = new Date().getFullYear()

  if (enrollmentYear > currentYear || enrollmentYear < 1900) {
    return 'Ano da matrícula inválido.'
  }

  return null
}

const normalizeName = (input: string): string => input.replace(/\s+/g, ' ').trim()

const validateName = (input: string): string | null => {
  const value = normalizeName(input)

  if (value.length < 3) {
    return 'Nome deve ter pelo menos 3 caracteres'
  }

  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/.test(value)) {
    return 'Nome inválido. Use apenas letras e espaços'
  }

  if (!/[AEIOUaeiouÀ-ÖØ-öø-ÿ]/.test(value) || /(.)\1{3,}/.test(value)) {
    return 'Nome inválido. Informe um nome real'
  }

  if (SUSPICIOUS_NAME_PATTERN.test(value)) {
    return 'Nome inválido. Informe seu nome real'
  }

  return null
}

const subscribeClientStore = () => () => {}

const getStoredIdentity = (): { name: string; enrollment: string; hasIdentity: boolean } => {
  if (typeof window === 'undefined') {
    return { name: '', enrollment: '', hasIdentity: false }
  }

  try {
    const savedEnrollment = (localStorage.getItem('vs_viewer_enrollment') ?? '').trim().toUpperCase()
    const savedName = normalizeName(localStorage.getItem('vs_viewer_name') ?? '')
    const hasInstitutionalIdentity =
      savedEnrollment !== '' &&
      !savedEnrollment.startsWith('VIS-') &&
      savedName !== '' &&
      ENROLLMENT_PATTERN.test(savedEnrollment)

    return {
      name: savedName,
      enrollment: hasInstitutionalIdentity ? savedEnrollment : '',
      hasIdentity: hasInstitutionalIdentity,
    }
  } catch (err) {
    console.warn('localStorage indisponível (modo privado?):', err)
    return { name: '', enrollment: '', hasIdentity: false }
  }
}

export const useViewerController = () => {
  const deps = useMemo(() => createViewerCompositionRoot(), [])
  const initialIdentity = useMemo(() => getStoredIdentity(), [])
  const isClient = useSyncExternalStore(
    subscribeClientStore,
    () => true,
    () => false
  )

  const [isConnected, setIsConnected] = useState(false)
  const [roomState, setRoomState] = useState<RoomState | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [hasViewerIdentity, setHasViewerIdentity] = useState(() => initialIdentity.hasIdentity)
  const [viewerName, setViewerName] = useState(() => initialIdentity.name)
  const [viewerEnrollment, setViewerEnrollment] = useState(() => initialIdentity.enrollment)
  const [identityError, setIdentityError] = useState('')
  const [networkName, setNetworkName] = useState('')
  const [inputPassword, setInputPassword] = useState('')
  const [error, setError] = useState('')
  const [isFullScreen, setIsFullScreen] = useState(false)
  const [needsForcePlay, setNeedsForcePlay] = useState(false)
  const [activeProducerId, setActiveProducerId] = useState<string | null>(null)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const isConsumingRef = useRef(false)
  const isJoiningRef = useRef(false)
  const roomModeRef = useRef<RoomMode>('normal')
  const viewerEnrollmentRef = useRef(initialIdentity.enrollment)
  const hasViewerIdentityRef = useRef(initialIdentity.hasIdentity)
  const skipAutoIdentityRef = useRef(false)

  const roomMode: RoomMode = roomState?.config?.roomMode ?? roomState?.roomMode ?? 'normal'

  useEffect(() => {
    roomModeRef.current = roomMode
  }, [roomMode])

  const syncVisibility = useCallback(() => {
    deps.signaling.reportVisibility(document.visibilityState === 'visible' && document.hasFocus())
  }, [deps])

  // Lida com mudanças de visibilidade da aba e eventos de sinalização
  useEffect(() => {
    const handleVisibility = () => syncVisibility()
    const handleFocus = () => syncVisibility()
    const handleBlur = () => syncVisibility()
    const handlePageShow = () => syncVisibility()
    const handlePageHide = () => deps.signaling.reportVisibility(false)

    document.addEventListener('visibilitychange', handleVisibility)
    window.addEventListener('focus', handleFocus)
    window.addEventListener('blur', handleBlur)
    window.addEventListener('pageshow', handlePageShow)
    window.addEventListener('pagehide', handlePageHide)

    const unsubConnect = deps.signaling.onConnect(() => {
      setIsConnected(true)
      syncVisibility()
    })
    const unsubDisconnect = deps.signaling.onDisconnect(() => setIsConnected(false))
    const unsubServerInfo = deps.signaling.onServerInfo((info) => {
      setNetworkName(info.network || '')
    })

    const unsubRoomState = deps.signaling.onRoomState((state) => {
      const nextRoomMode: RoomMode = state.config?.roomMode ?? state.roomMode ?? 'normal'
      roomModeRef.current = nextRoomMode
      setRoomState(state)

      if (nextRoomMode === 'institutional') {
        const currentEnrollment = viewerEnrollmentRef.current.trim().toUpperCase()
        if (!currentEnrollment || currentEnrollment.startsWith('VIS-') || !ENROLLMENT_PATTERN.test(currentEnrollment)) {
          if (currentEnrollment.startsWith('VIS-')) {
            setViewerEnrollment('')
            viewerEnrollmentRef.current = ''
          }
          setHasViewerIdentity(false)
          hasViewerIdentityRef.current = false
        }
      } else if (!hasViewerIdentityRef.current && !state.config?.hasPassword && !skipAutoIdentityRef.current) {
        try {
          const savedName = normalizeName(localStorage.getItem('vs_viewer_name') ?? '')
          if (savedName !== '' && validateName(savedName) === null) {
            const visitorId =
              viewerEnrollmentRef.current.trim() ||
              `VIS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
            setViewerName(savedName)
            setViewerEnrollment(visitorId)
            viewerEnrollmentRef.current = visitorId
            setHasViewerIdentity(true)
            hasViewerIdentityRef.current = true
          }
        } catch {
          // Ignora erro em modo privado
        }
      }

      if (state.isStreaming) {
        if (state.config?.producerId) setActiveProducerId(state.config.producerId)
      } else {
        // Stream encerrado — limpa estado da transmissão mantendo identidade
        setIsAuthenticated(false)
        isJoiningRef.current = false
        setActiveProducerId(null)
        setNeedsForcePlay(false)
        setInputPassword('')
        setError('')
        isConsumingRef.current = false
        deps.consumer.dispose()
        if (videoRef.current) videoRef.current.srcObject = null
      }
    })

    const unsubAuthorized = deps.signaling.onAuthorized(() => {
      isJoiningRef.current = false
      setIsAuthenticated(true)
      setError('')
      syncVisibility()
    })

    const unsubNewProducer = deps.signaling.onNewProducer(setActiveProducerId)
    const unsubError = deps.signaling.onError((err) => {
      setError(err)
      isJoiningRef.current = false
      if (err.toLowerCase().includes('senha') && roomModeRef.current !== 'institutional') {
        skipAutoIdentityRef.current = true
        setHasViewerIdentity(false)
        hasViewerIdentityRef.current = false
      }
    })

    const onFsChange = () => {
      const doc = document as Document & { webkitFullscreenElement?: Element | null }
      setIsFullScreen(!!(document.fullscreenElement || doc.webkitFullscreenElement))
    }
    document.addEventListener('fullscreenchange', onFsChange)
    document.addEventListener('webkitfullscreenchange', onFsChange)

    return () => {
      document.removeEventListener('visibilitychange', handleVisibility)
      window.removeEventListener('focus', handleFocus)
      window.removeEventListener('blur', handleBlur)
      window.removeEventListener('pageshow', handlePageShow)
      window.removeEventListener('pagehide', handlePageHide)
      document.removeEventListener('fullscreenchange', onFsChange)
      document.removeEventListener('webkitfullscreenchange', onFsChange)
      unsubConnect()
      unsubDisconnect()
      unsubServerInfo()
      unsubRoomState()
      unsubAuthorized()
      unsubNewProducer()
      unsubError()
      deps.signaling.dispose()
      deps.consumer.dispose()
    }
  }, [deps, syncVisibility])

  useEffect(() => {
    if (!hasViewerIdentity) return
    if (!roomState?.isStreaming) return
    if (isAuthenticated || isJoiningRef.current) return

    isJoiningRef.current = true
    deps.signaling.joinRoom(inputPassword, {
      enrollment: viewerEnrollment.trim() || `VIS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      name: viewerName.trim(),
    })
  }, [
    deps,
    hasViewerIdentity,
    isAuthenticated,
    roomState?.isStreaming,
    inputPassword,
    viewerEnrollment,
    viewerName,
  ])

  // Dispara o consumo quando o viewer é autenticado e há um producer ativo
  useEffect(() => {
    if (!isAuthenticated || !activeProducerId || isConsumingRef.current) return
    isConsumingRef.current = true

    deps.consumer.consumeStream(activeProducerId)
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current.play()
            .then(() => setNeedsForcePlay(false))
            .catch(() => setNeedsForcePlay(true))
        }
      })
      .catch(() => {
        isConsumingRef.current = false
      })
  }, [isAuthenticated, activeProducerId, deps])

  // ── Sincronizador de Latência Zero (Catch-Up de Baixa Latência) ──
  // Se o buffer do navegador acumular mais de 350ms de atraso devido a oscilações da Wi-Fi,
  // força o video.currentTime a pular direto para a borda do tempo real (buffered.end).
  useEffect(() => {
    if (!isAuthenticated || !activeProducerId) return

    const interval = setInterval(() => {
      const video = videoRef.current
      if (!video || video.paused || !video.buffered.length) return

      try {
        const liveEdge = video.buffered.end(video.buffered.length - 1)
        const delay = liveEdge - video.currentTime

        if (delay > 0.35) {
          video.currentTime = liveEdge
        }
      } catch {
        // Ignora erros de buffer vazios em transições
      }
    }, 1000)

    return () => clearInterval(interval)
  }, [isAuthenticated, activeProducerId])

  const joinRoom = useCallback(() => {
    if (roomState?.config?.hasPassword && !inputPassword.trim()) {
      setError('Digite a senha da sala')
      return
    }

    isJoiningRef.current = true
    deps.signaling.joinRoom(inputPassword, {
      enrollment: viewerEnrollment.trim() || `VIS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`,
      name: viewerName.trim(),
    })
  }, [deps, inputPassword, roomState?.config?.hasPassword, viewerEnrollment, viewerName])

  const submitViewerIdentity = useCallback(() => {
    const isInstitutional = roomMode === 'institutional'
    const normalizedEnrollment = viewerEnrollment.trim().toUpperCase()
    const normalizedName = normalizeName(viewerName)

    if (!normalizedName) {
      setIdentityError('Informe seu nome para continuar')
      return
    }

    if (isInstitutional) {
      if (!normalizedEnrollment) {
        setIdentityError('Preencha a matrícula para continuar')
        return
      }

      const enrollmentError = validateEnrollment(normalizedEnrollment)
      if (enrollmentError) {
        setIdentityError(enrollmentError)
        return
      }
    }

    const nameError = validateName(normalizedName)
    if (nameError) {
      setIdentityError(nameError)
      return
    }

    const finalEnrollment = isInstitutional
      ? normalizedEnrollment
      : (ENROLLMENT_PATTERN.test(normalizedEnrollment)
          ? normalizedEnrollment
          : `VIS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`)

    skipAutoIdentityRef.current = false
    setViewerEnrollment(finalEnrollment)
    viewerEnrollmentRef.current = finalEnrollment
    setViewerName(normalizedName)
    setIdentityError('')
    setError('')
    setHasViewerIdentity(true)
    hasViewerIdentityRef.current = true

    // Persiste no localStorage para evitar redigitar na próxima visita
    try {
      if (isInstitutional) {
        localStorage.setItem('vs_viewer_enrollment', finalEnrollment)
      }
      localStorage.setItem('vs_viewer_name', normalizedName)
    } catch {
      // Ignora erro em modo privado
    }
  }, [roomMode, viewerEnrollment, viewerName])

  const exitToIdentityGate = useCallback(() => {
    skipAutoIdentityRef.current = true
    isJoiningRef.current = false
    isConsumingRef.current = false
    hasViewerIdentityRef.current = false
    setHasViewerIdentity(false)
    setIsAuthenticated(false)
    setActiveProducerId(null)
    setNeedsForcePlay(false)
    setInputPassword('')
    setError('')
    setIdentityError('')

    if (viewerEnrollmentRef.current.startsWith('VIS-')) {
      viewerEnrollmentRef.current = ''
      setViewerEnrollment('')
    }

    deps.consumer.dispose()
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    const doc = document as Document & {
      webkitFullscreenElement?: Element | null
      webkitExitFullscreen?: () => Promise<void> | void
    }
    if (document.fullscreenElement) {
      document.exitFullscreen?.().catch(() => {})
    } else if (doc.webkitFullscreenElement) {
      doc.webkitExitFullscreen?.()
    }

    deps.signaling.leaveRoom()
  }, [deps])

  const onViewerEnrollmentChange = useCallback((value: string) => {
    const nextValue = value.toUpperCase().replace(/\s+/g, '')
    setViewerEnrollment(nextValue)
    viewerEnrollmentRef.current = nextValue
    setIdentityError('')
  }, [])

  const onViewerNameChange = useCallback((value: string) => {
    setViewerName(value)
    setIdentityError('')
  }, [])

  const forcePlay = useCallback(() => {
    videoRef.current?.play()
      .then(() => setNeedsForcePlay(false))
      .catch(() => {})
  }, [])

  const toggleFullScreen = useCallback(() => {
    const el = containerRef.current as (HTMLDivElement & {
      webkitRequestFullscreen?: () => Promise<void> | void
    }) | null
    const video = videoRef.current as (HTMLVideoElement & {
      webkitEnterFullscreen?: () => void
    }) | null
    if (!el || !video) return

    const isIphone = /iPhone/i.test(navigator.userAgent)
    if (isIphone) {
      if (video.webkitEnterFullscreen) video.webkitEnterFullscreen()
      else video.requestFullscreen?.()
      return
    }

    const doc = document as Document & {
      webkitFullscreenElement?: Element | null
      webkitExitFullscreen?: () => Promise<void> | void
    }
    if (!document.fullscreenElement && !doc.webkitFullscreenElement) {
      if (el.requestFullscreen) {
        el.requestFullscreen().catch(() => {})
      } else if (el.webkitRequestFullscreen) {
        el.webkitRequestFullscreen()
      }
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().catch(() => {})
      } else if (doc.webkitExitFullscreen) {
        doc.webkitExitFullscreen()
      }
    }
  }, [])

  return {
    isClient,
    isConnected,
    networkName,
    roomState,
    roomMode,
    isAuthenticated,
    hasViewerIdentity,
    viewerName,
    setViewerName: onViewerNameChange,
    viewerEnrollment,
    setViewerEnrollment: onViewerEnrollmentChange,
    identityError,
    inputPassword,
    setInputPassword,
    error,
    isFullScreen,
    needsForcePlay,
    videoRef,
    containerRef,
    submitViewerIdentity,
    joinRoom,
    leaveRoom: exitToIdentityGate,
    changeIdentity: exitToIdentityGate,
    forcePlay,
    toggleFullScreen,
  }
}
