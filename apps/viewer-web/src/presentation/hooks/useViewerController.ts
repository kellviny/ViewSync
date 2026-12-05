'use client'

import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createViewerCompositionRoot } from '../../application/compositionRoot'
import type { AppMode, RoomState } from '../../domain/models/RoomState'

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

const validateNormalName = (input: string): string | null => {
  const value = normalizeName(input)

  if (value.length < 2) {
    return 'Informe um nome com pelo menos 2 caracteres'
  }

  if (value.length > 80) {
    return 'Nome muito longo'
  }

  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ0-9' ._-]+$/.test(value) || !/[A-Za-zÀ-ÖØ-öø-ÿ0-9]/.test(value)) {
    return 'Nome inválido. Use letras ou números'
  }

  return null
}

export const useViewerController = () => {
  const deps = useMemo(() => createViewerCompositionRoot(), [])

  const [isClient, setIsClient] = useState(false)
  const [isConnected, setIsConnected] = useState(false)
  const [roomState, setRoomState] = useState<RoomState | null>(null)
  const [isAuthenticated, setIsAuthenticated] = useState(false)
  const [hasViewerIdentity, setHasViewerIdentity] = useState(false)
  const [viewerName, setViewerName] = useState('')
  const [viewerEnrollment, setViewerEnrollment] = useState('')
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
  const guestIdRef = useRef<string>('')
  const autoLoginEvaluatedModeRef = useRef<AppMode | null>(null)

  const isInstitutional =
    (roomState?.appMode ?? roomState?.config?.appMode) === 'institutional'

  const syncVisibility = useCallback(() => {
    deps.signaling.reportVisibility(document.visibilityState === 'visible' && document.hasFocus())
  }, [deps])

  // Lida com mudanças de visibilidade da aba e inicialização client-side
  useEffect(() => {
    setIsClient(true)

    // Inicializa localStorage com segurança (evita erro no Safari Private Mode)
    try {
      const savedEnrollment = (localStorage.getItem('vs_viewer_enrollment') ?? '').trim().toUpperCase()
      const savedGuestId = (localStorage.getItem('vs_viewer_guest_id') ?? '').trim().toUpperCase()
      const savedName = normalizeName(localStorage.getItem('vs_viewer_name') ?? '')

      if (savedGuestId && /^ALU-[A-Z0-9]{4,}$/.test(savedGuestId)) {
        guestIdRef.current = savedGuestId
      }

      if (savedName && validateNormalName(savedName) === null) {
        setViewerName(savedName)
      }

      if (savedEnrollment && validateEnrollment(savedEnrollment) === null) {
        setViewerEnrollment(savedEnrollment)
      }
    } catch (err) {
      console.warn('localStorage indisponível (modo privado?):', err)
    }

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
      setRoomState(state)

      if (state.isStreaming) {
        if (state.config?.producerId) setActiveProducerId(state.config.producerId)
      } else {
        // Stream encerrado — limpa tudo
        setIsAuthenticated(false)
        isJoiningRef.current = false
        setActiveProducerId(null)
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
      const lower = err.toLowerCase()
      if (lower.includes('senha') || lower.includes('matrícula') || lower.includes('nome')) {
        setHasViewerIdentity(false)
      }
    })

    // Fullscreen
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

  // Auto-login e revalidação dinâmica quando o modo da sala ('normal' | 'institutional') chega ou muda
  useEffect(() => {
    if (!roomState) return
    const currentMode: AppMode =
      (roomState.appMode ?? roomState.config?.appMode) === 'institutional'
        ? 'institutional'
        : 'normal'
    const roomNeedsPassword = Boolean(roomState.config?.hasPassword)

    if (roomNeedsPassword && !inputPassword.trim() && !isAuthenticated) {
      if (hasViewerIdentity) {
        setHasViewerIdentity(false)
      }
      autoLoginEvaluatedModeRef.current = currentMode
      return
    }

    if (currentMode === 'institutional') {
      const hasValidInstIdentity =
        validateEnrollment(viewerEnrollment) === null && validateName(viewerName) === null

      if (hasViewerIdentity && !hasValidInstIdentity) {
        setHasViewerIdentity(false)
        return
      }

      if (!hasViewerIdentity && autoLoginEvaluatedModeRef.current !== 'institutional') {
        autoLoginEvaluatedModeRef.current = 'institutional'
        if (hasValidInstIdentity && !roomNeedsPassword) {
          setHasViewerIdentity(true)
        }
      }
      return
    }

    // Modo normal
    if (!hasViewerIdentity && autoLoginEvaluatedModeRef.current !== 'normal') {
      autoLoginEvaluatedModeRef.current = 'normal'
      if (validateNormalName(viewerName) === null && !roomNeedsPassword) {
        setHasViewerIdentity(true)
      }
    }
  }, [roomState, viewerEnrollment, viewerName, hasViewerIdentity, inputPassword, isAuthenticated])

  useEffect(() => {
    if (!hasViewerIdentity) return
    if (!roomState?.isStreaming) return
    if (isAuthenticated || isJoiningRef.current) return

    const effectiveEnrollment = isInstitutional
      ? viewerEnrollment.trim()
      : viewerEnrollment.trim() || guestIdRef.current || ''

    isJoiningRef.current = true
    deps.signaling.joinRoom(inputPassword, {
      enrollment: effectiveEnrollment,
      name: viewerName.trim(),
    })
  }, [
    deps,
    hasViewerIdentity,
    isAuthenticated,
    isInstitutional,
    roomState?.isStreaming,
    inputPassword,
    viewerEnrollment,
    viewerName,
  ])

  // Dispara o consumo quando o viewer é autenticado e há um producer ativo
  useEffect(() => {
    if (!isAuthenticated || !activeProducerId || isConsumingRef.current) return
    isConsumingRef.current = true

    deps.consumer
      .consumeStream(activeProducerId)
      .then((stream) => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream
          videoRef.current
            .play()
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

  const joinRoom = () => {
    if (roomState?.config?.hasPassword && !inputPassword.trim()) {
      setError('Digite a senha da sala')
      return
    }

    const effectiveEnrollment = isInstitutional
      ? viewerEnrollment.trim()
      : viewerEnrollment.trim() || guestIdRef.current || ''

    isJoiningRef.current = true
    deps.signaling.joinRoom(inputPassword, {
      enrollment: effectiveEnrollment,
      name: viewerName.trim(),
    })
  }

  const submitViewerIdentity = () => {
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

      const nameError = validateName(normalizedName)
      if (nameError) {
        setIdentityError(nameError)
        return
      }

      if (roomState?.config?.hasPassword && !inputPassword.trim()) {
        setIdentityError('Digite a senha da sala')
        return
      }

      setViewerEnrollment(normalizedEnrollment)
      setViewerName(normalizedName)
      setIdentityError('')
      setError('')
      setHasViewerIdentity(true)

      try {
        localStorage.setItem('vs_viewer_enrollment', normalizedEnrollment)
        localStorage.setItem('vs_viewer_name', normalizedName)
      } catch {
        // Ignora erro em modo privado
      }
      return
    }

    const normalNameError = validateNormalName(normalizedName)
    if (normalNameError) {
      setIdentityError(normalNameError)
      return
    }

    if (roomState?.config?.hasPassword && !inputPassword.trim()) {
      setIdentityError('Digite a senha da sala')
      return
    }

    if (!guestIdRef.current) {
      guestIdRef.current = `ALU-${Math.random().toString(36).substring(2, 7).toUpperCase()}`
    }

    setViewerName(normalizedName)
    setIdentityError('')
    setError('')
    setHasViewerIdentity(true)

    // ── Persiste no localStorage para auto-login apenas com nome no modo padrão ──
    try {
      localStorage.setItem('vs_viewer_name', normalizedName)
      localStorage.setItem('vs_viewer_guest_id', guestIdRef.current)
    } catch {
      // Ignora erro em modo privado
    }
  }

  const resetViewerIdentity = useCallback(() => {
    const doc = document as Document & {
      webkitFullscreenElement?: Element | null
      webkitExitFullscreen?: () => Promise<void>
    }
    if (document.fullscreenElement || doc.webkitFullscreenElement) {
      ;(document.exitFullscreen?.() ?? doc.webkitExitFullscreen?.())?.catch(() => {})
    }

    const currentMode: AppMode = isInstitutional ? 'institutional' : 'normal'
    autoLoginEvaluatedModeRef.current = currentMode
    isJoiningRef.current = false
    isConsumingRef.current = false

    deps.signaling.reportVisibility(false)
    deps.consumer.dispose()
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    setIsAuthenticated(false)
    setHasViewerIdentity(false)
    setNeedsForcePlay(false)
    setIdentityError('')
    setError('')

    try {
      localStorage.removeItem('vs_viewer_name')
      localStorage.removeItem('vs_viewer_enrollment')
    } catch {
      // Ignora erro em modo privado
    }
  }, [deps, isInstitutional])

  const onViewerEnrollmentChange = (value: string) => {
    setViewerEnrollment(value.toUpperCase().replace(/\s+/g, ''))
    setIdentityError('')
    setError('')
  }

  const onViewerNameChange = (value: string) => {
    setViewerName(value)
    setIdentityError('')
    setError('')
  }

  const onInputPasswordChange = (value: string) => {
    setInputPassword(value)
    setIdentityError('')
    setError('')
  }

  const forcePlay = useCallback(() => {
    videoRef.current
      ?.play()
      .then(() => setNeedsForcePlay(false))
      .catch(() => {})
  }, [])

  const toggleFullScreen = useCallback(() => {
    const el = containerRef.current
    const video = videoRef.current
    if (!el || !video) return

    const isIphone = /iPhone/i.test(navigator.userAgent)
    if (isIphone) {
      const iosVideo = video as HTMLVideoElement & { webkitEnterFullscreen?: () => void }
      if (iosVideo.webkitEnterFullscreen) iosVideo.webkitEnterFullscreen()
      else video.requestFullscreen?.()
      return
    }

    const doc = document as Document & {
      webkitFullscreenElement?: Element | null
      webkitExitFullscreen?: () => Promise<void>
    }
    const fsEl = el as HTMLDivElement & { webkitRequestFullscreen?: () => Promise<void> }

    if (!document.fullscreenElement && !doc.webkitFullscreenElement) {
      ;(el.requestFullscreen?.() ?? fsEl.webkitRequestFullscreen?.())?.catch(() => {})
    } else {
      ;(document.exitFullscreen?.() ?? doc.webkitExitFullscreen?.())?.catch(() => {})
    }
  }, [])

  return {
    isClient,
    isConnected,
    isInstitutional,
    networkName,
    roomState,
    isAuthenticated,
    hasViewerIdentity,
    viewerName,
    setViewerName: onViewerNameChange,
    viewerEnrollment,
    setViewerEnrollment: onViewerEnrollmentChange,
    identityError,
    inputPassword,
    setInputPassword: onInputPasswordChange,
    error,
    isFullScreen,
    needsForcePlay,
    videoRef,
    containerRef,
    submitViewerIdentity,
    resetViewerIdentity,
    joinRoom,
    forcePlay,
    toggleFullScreen,
  }
}
