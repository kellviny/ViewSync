'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createViewerCompositionRoot } from '../../application/compositionRoot'
import type {
  ChatMessage,
  ChatMode,
  RoomMode,
  RoomState,
  SharedFile,
  StudentUploadResult,
} from '../../domain/models/RoomState'
import { postStudentUpload } from '../../infrastructure/files/studentUploadClient'

const ENROLLMENT_PATTERN = /^(\d{4})(\d{3})([A-Z]{4})(\d{4})$/
const SUSPICIOUS_NAME_PATTERN = /\b(teste|test|asdf|qwerty|admin|usuario|nome|zoado)\b/i

const VISITOR_ID_STORAGE_KEY = 'vs_viewer_visitor_id'
const ENROLLMENT_STORAGE_KEY = 'vs_viewer_enrollment'
const NAME_STORAGE_KEY = 'vs_viewer_name'
const PINS_STORAGE_KEY = 'vs_viewer_pins'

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

const generateVisitorId = (): string => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'
  let suffix = ''
  for (let i = 0; i < 6; i += 1) {
    suffix += chars.charAt(Math.floor(Math.random() * chars.length))
  }
  return `VIS-${suffix}`
}

/**
 * Obtém ou cria um ID estável de visitante (VIS-XXXXXX) persistido em localStorage,
 * evitando geração de novo ID ao recarregar a página (F5).
 */
const getOrCreateVisitorId = (): string => {
  if (typeof window === 'undefined') {
    return ''
  }

  try {
    const existing = (localStorage.getItem(VISITOR_ID_STORAGE_KEY) ?? '').trim().toUpperCase()
    if (/^VIS-[A-Z0-9]{4,}$/.test(existing)) {
      return existing
    }
    const created = generateVisitorId()
    localStorage.setItem(VISITOR_ID_STORAGE_KEY, created)
    return created
  } catch {
    return generateVisitorId()
  }
}

const loadStoredPins = (): ChatMessage[] => {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(PINS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : []
  } catch {
    return []
  }
}

const saveStoredPins = (pins: ChatMessage[]): void => {
  if (typeof window === 'undefined') return
  try {
    localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify(pins))
  } catch {
    // Ignora erro em modo privado
  }
}

const subscribeClientStore = () => () => {}

const getStoredIdentity = (): { name: string; enrollment: string; hasIdentity: boolean } => {
  if (typeof window === 'undefined') {
    return { name: '', enrollment: '', hasIdentity: false }
  }

  try {
    const savedEnrollment = (localStorage.getItem(ENROLLMENT_STORAGE_KEY) ?? '').trim().toUpperCase()
    const savedName = normalizeName(localStorage.getItem(NAME_STORAGE_KEY) ?? '')
    const hasValidName = savedName !== '' && validateName(savedName) === null
    const hasInstitutionalIdentity =
      savedEnrollment !== '' &&
      !savedEnrollment.startsWith('VIS-') &&
      ENROLLMENT_PATTERN.test(savedEnrollment) &&
      validateEnrollment(savedEnrollment) === null &&
      hasValidName

    if (hasInstitutionalIdentity) {
      return {
        name: savedName,
        enrollment: savedEnrollment,
        hasIdentity: true,
      }
    }

    if (hasValidName) {
      const visitorId = getOrCreateVisitorId()
      return {
        name: savedName,
        enrollment: visitorId,
        hasIdentity: true,
      }
    }

    return {
      name: savedName,
      enrollment: savedEnrollment && ENROLLMENT_PATTERN.test(savedEnrollment) ? savedEnrollment : '',
      hasIdentity: false,
    }
  } catch (err) {
    console.warn('localStorage indisponível (modo privado?):', err)
    return { name: '', enrollment: '', hasIdentity: false }
  }
}

const hasValidInstitutionalEnrollment = (enrollment: string): boolean => {
  const normalized = enrollment.trim().toUpperCase()
  return (
    normalized !== '' &&
    !normalized.startsWith('VIS-') &&
    ENROLLMENT_PATTERN.test(normalized) &&
    validateEnrollment(normalized) === null
  )
}

const syncVideoToLiveEdge = (video: HTMLVideoElement): void => {
  if (!video.buffered.length) return
  try {
    const liveEdge = video.buffered.end(video.buffered.length - 1)
    if (Number.isFinite(liveEdge) && Math.abs(liveEdge - video.currentTime) > 0.15) {
      video.currentTime = liveEdge
    }
  } catch {
    // Ignora erros de buffer vazio em transições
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
  const [socketId, setSocketId] = useState<string | null>(null)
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

  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [pinnedMessage, setPinnedMessage] = useState<ChatMessage | null>(null)
  const [savedPins, setSavedPins] = useState<ChatMessage[]>(() => loadStoredPins())
  const [unreadChatCount, setUnreadChatCount] = useState(0)
  const [isHandRaised, setIsHandRaised] = useState(false)
  const [files, setFiles] = useState<SharedFile[]>([])
  const [filesEnabled, setFilesEnabled] = useState(true)

  const videoRef = useRef<HTMLVideoElement | null>(null)
  const containerRef = useRef<HTMLDivElement | null>(null)
  const isConsumingRef = useRef(false)
  const isJoiningRef = useRef(false)
  const roomModeRef = useRef<RoomMode>('normal')
  const roomStateRef = useRef<RoomState | null>(null)
  const isAuthenticatedRef = useRef(false)
  const inputPasswordRef = useRef('')
  const viewerNameRef = useRef(initialIdentity.name)
  const viewerEnrollmentRef = useRef(initialIdentity.enrollment)
  const hasViewerIdentityRef = useRef(initialIdentity.hasIdentity)
  const skipAutoIdentityRef = useRef(false)
  const isChatOpenRef = useRef(false)
  const seenMessageIdsRef = useRef<Set<string>>(new Set())

  const roomMode: RoomMode = roomState?.config?.roomMode ?? roomState?.roomMode ?? 'normal'
  const chatMode: ChatMode = roomState?.chatMode ?? 'all'
  const chatPaused = Boolean(roomState?.chatPaused)
  const studentUploadsEnabled = Boolean(roomState?.studentUploadsEnabled)
  const maxUploadSizeMb =
    typeof roomState?.maxUploadSizeMb === 'number' && roomState.maxUploadSizeMb > 0
      ? roomState.maxUploadSizeMb
      : 10
  const serverOrigin = deps.signaling.getServerOrigin()

  useEffect(() => {
    roomModeRef.current = roomMode
  }, [roomMode])

  useEffect(() => {
    inputPasswordRef.current = inputPassword
  }, [inputPassword])

  useEffect(() => {
    viewerNameRef.current = viewerName
  }, [viewerName])

  const syncVisibility = useCallback(() => {
    deps.signaling.reportVisibility(document.visibilityState === 'visible' && document.hasFocus())
  }, [deps])

  const persistPinLocally = useCallback((pin: ChatMessage) => {
    setSavedPins((prev) => {
      if (prev.some((item) => item.id === pin.id)) return prev
      const next = [...prev, pin]
      saveStoredPins(next)
      return next
    })
  }, [])

  const clearSavedPins = useCallback(() => {
    setSavedPins([])
    saveStoredPins([])
  }, [])

  const setChatDrawerOpen = useCallback((isOpen: boolean) => {
    isChatOpenRef.current = isOpen
    if (isOpen) {
      setUnreadChatCount(0)
    }
  }, [])

  const resetSessionToGate = useCallback(
    (gateErrorMessage = '') => {
      skipAutoIdentityRef.current = true
      isJoiningRef.current = false
      isConsumingRef.current = false
      isAuthenticatedRef.current = false
      hasViewerIdentityRef.current = false
      isChatOpenRef.current = false
      setHasViewerIdentity(false)
      setIsAuthenticated(false)
      setActiveProducerId(null)
      setNeedsForcePlay(false)
      setInputPassword('')
      inputPasswordRef.current = ''
      setError(gateErrorMessage)
      setIdentityError('')
      setIsHandRaised(false)
      setMessages([])
      setUnreadChatCount(0)
      seenMessageIdsRef.current.clear()

      if (viewerEnrollmentRef.current.startsWith('VIS-')) {
        viewerEnrollmentRef.current = ''
        setViewerEnrollment('')
      }

      deps.consumer.dispose()
      if (videoRef.current) {
        videoRef.current.srcObject = null
      }

      const iosVideo = videoRef.current as (HTMLVideoElement & {
        webkitDisplayingFullscreen?: boolean
        webkitExitFullscreen?: () => void
      }) | null
      if (iosVideo?.webkitDisplayingFullscreen) {
        iosVideo.webkitExitFullscreen?.()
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
      setIsFullScreen(false)

      deps.signaling.leaveRoom()
    },
    [deps]
  )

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
      setSocketId(deps.signaling.getSocketId())
      syncVisibility()

      // Recupera presença no servidor após reconexão de rede mantendo a mesma identidade
      if (
        hasViewerIdentityRef.current &&
        isAuthenticatedRef.current &&
        roomStateRef.current?.isStreaming &&
        !isJoiningRef.current
      ) {
        isJoiningRef.current = true
        deps.signaling.joinRoom(inputPasswordRef.current, {
          enrollment: viewerEnrollmentRef.current.trim() || getOrCreateVisitorId(),
          name: viewerNameRef.current.trim(),
        })
      }
    })
    const unsubDisconnect = deps.signaling.onDisconnect(() => {
      setIsConnected(false)
      setSocketId(null)
    })
    const unsubServerInfo = deps.signaling.onServerInfo((info) => {
      setNetworkName(info.network || '')
    })

    const unsubRoomState = deps.signaling.onRoomState((state) => {
      const nextRoomMode: RoomMode = state.config?.roomMode ?? state.roomMode ?? 'normal'
      roomModeRef.current = nextRoomMode
      roomStateRef.current = state
      setRoomState(state)

      if (typeof state.filesEnabled === 'boolean') {
        setFilesEnabled(state.filesEnabled)
      }

      const nextPinned = state.pinnedMessage ?? null
      setPinnedMessage(nextPinned)
      if (nextPinned) {
        persistPinLocally(nextPinned)
      }

      if (nextRoomMode === 'institutional') {
        const currentEnrollment = viewerEnrollmentRef.current.trim().toUpperCase()
        if (!hasValidInstitutionalEnrollment(currentEnrollment)) {
          let restoredInstitutional = false
          if (!skipAutoIdentityRef.current) {
            try {
              const savedEnrollment = (localStorage.getItem(ENROLLMENT_STORAGE_KEY) ?? '').trim().toUpperCase()
              const savedName = normalizeName(localStorage.getItem(NAME_STORAGE_KEY) ?? '')
              if (hasValidInstitutionalEnrollment(savedEnrollment) && savedName !== '' && validateName(savedName) === null) {
                setViewerName(savedName)
                viewerNameRef.current = savedName
                setViewerEnrollment(savedEnrollment)
                viewerEnrollmentRef.current = savedEnrollment
                setHasViewerIdentity(true)
                hasViewerIdentityRef.current = true
                restoredInstitutional = true
              }
            } catch {
              // Ignora erro em modo privado
            }
          }

          if (!restoredInstitutional) {
            if (currentEnrollment.startsWith('VIS-')) {
              setViewerEnrollment('')
              viewerEnrollmentRef.current = ''
            }
            setHasViewerIdentity(false)
            hasViewerIdentityRef.current = false
          }
        }
      } else {
        if (!hasViewerIdentityRef.current && !state.config?.hasPassword && !skipAutoIdentityRef.current) {
          try {
            const savedName = normalizeName(localStorage.getItem(NAME_STORAGE_KEY) ?? '')
            if (savedName !== '' && validateName(savedName) === null) {
              const visitorId = getOrCreateVisitorId()
              setViewerName(savedName)
              viewerNameRef.current = savedName
              setViewerEnrollment(visitorId)
              viewerEnrollmentRef.current = visitorId
              setHasViewerIdentity(true)
              hasViewerIdentityRef.current = true
            }
          } catch {
            // Ignora erro em modo privado
          }
        } else if (
          hasViewerIdentityRef.current &&
          state.isStreaming &&
          state.config?.hasPassword &&
          !isAuthenticatedRef.current &&
          !inputPasswordRef.current.trim()
        ) {
          // Sala protegida por senha requer digitação da senha na portaria ao recarregar
          setHasViewerIdentity(false)
          hasViewerIdentityRef.current = false
        }
      }

      // Sincroniza estado da mão levantada com a lista de presença do servidor
      const activeSocketId = deps.signaling.getSocketId()
      const currentEnrollment = viewerEnrollmentRef.current.trim().toUpperCase()
      const myPresence = state.viewers?.find(
        (v) =>
          (activeSocketId && v.socketId === activeSocketId) ||
          (currentEnrollment !== '' && v.enrollment.toUpperCase() === currentEnrollment)
      )
      if (myPresence) {
        setIsHandRaised(Boolean(myPresence.handRaisedAt))
      } else if (!state.isStreaming) {
        setIsHandRaised(false)
      }

      if (state.isStreaming) {
        if (state.config?.producerId) setActiveProducerId(state.config.producerId)
      } else {
        // Stream encerrado — limpa estado da transmissão mantendo identidade e notas locais
        setIsAuthenticated(false)
        isAuthenticatedRef.current = false
        isJoiningRef.current = false
        setActiveProducerId(null)
        setIsFullScreen(false)
        setNeedsForcePlay(false)
        setInputPassword('')
        inputPasswordRef.current = ''
        setError('')
        setIsHandRaised(false)
        setMessages([])
        setUnreadChatCount(0)
        seenMessageIdsRef.current.clear()
        isConsumingRef.current = false
        deps.consumer.dispose()
        if (videoRef.current) videoRef.current.srcObject = null
      }
    })

    const unsubAuthorized = deps.signaling.onAuthorized(() => {
      isJoiningRef.current = false
      isAuthenticatedRef.current = true
      setIsAuthenticated(true)
      setSocketId(deps.signaling.getSocketId())
      setError('')
      syncVisibility()
    })

    const unsubNewProducer = deps.signaling.onNewProducer(setActiveProducerId)
    const unsubKicked = deps.signaling.onKicked((reason) => {
      const kickMessage = reason?.trim() || 'Você foi removido da sala pelo anfitrião.'
      resetSessionToGate(kickMessage)
    })
    const unsubError = deps.signaling.onError((err) => {
      setError(err)
      isJoiningRef.current = false
      if (!isAuthenticatedRef.current) {
        skipAutoIdentityRef.current = true
        setHasViewerIdentity(false)
        hasViewerIdentityRef.current = false
      }
    })

    const unsubChatHistory = deps.signaling.onChatHistory((history) => {
      const unique: ChatMessage[] = []
      const seen = new Set<string>()
      for (const item of history) {
        if (!item?.id || seen.has(item.id)) continue
        seen.add(item.id)
        unique.push(item)
        if (item.isPinned) {
          persistPinLocally(item)
        }
      }
      seenMessageIdsRef.current = seen
      setMessages(unique)
    })

    const unsubChatMessage = deps.signaling.onChatMessage((msg) => {
      if (!msg?.id) return
      const alreadySeen = seenMessageIdsRef.current.has(msg.id)
      seenMessageIdsRef.current.add(msg.id)

      setMessages((prev) => {
        if (prev.some((existing) => existing.id === msg.id)) return prev
        return [...prev, msg]
      })

      if (alreadySeen) return

      const activeSocketId = deps.signaling.getSocketId()
      const currentEnrollment = viewerEnrollmentRef.current.trim().toUpperCase()
      const senderUpper = msg.senderId.trim().toUpperCase()
      const recipientUpper = (msg.recipient || '').trim().toUpperCase()

      const isFromMe =
        (activeSocketId && msg.senderId === activeSocketId) ||
        (currentEnrollment !== '' && senderUpper === currentEnrollment)
      const isPrivate = Boolean(msg.recipient && msg.recipient !== 'all')
      const isToMe =
        !isPrivate ||
        (activeSocketId && msg.recipient === activeSocketId) ||
        (currentEnrollment !== '' && recipientUpper === currentEnrollment)

      if (!isFromMe && isToMe && !isChatOpenRef.current) {
        setUnreadChatCount((prev) => prev + 1)
      }
    })

    const unsubChatCleared = deps.signaling.onChatCleared(() => {
      seenMessageIdsRef.current.clear()
      setMessages([])
      setPinnedMessage(null)
      setUnreadChatCount(0)
    })

    const unsubFilesUpdate = deps.signaling.onFilesUpdate((payload) => {
      setFiles(payload.files)
      if (typeof payload.enabled === 'boolean') {
        setFilesEnabled(payload.enabled)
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
      unsubKicked()
      unsubError()
      unsubChatHistory()
      unsubChatMessage()
      unsubChatCleared()
      unsubFilesUpdate()
      deps.signaling.dispose()
      deps.consumer.dispose()
    }
  }, [deps, persistPinLocally, resetSessionToGate, syncVisibility])

  useEffect(() => {
    if (!hasViewerIdentity) return
    if (!roomState?.isStreaming) return
    if (isAuthenticated || isJoiningRef.current) return
    if (roomMode === 'normal' && roomState.config?.hasPassword && !inputPassword.trim()) return

    isJoiningRef.current = true
    deps.signaling.joinRoom(inputPassword, {
      enrollment: viewerEnrollment.trim() || getOrCreateVisitorId(),
      name: viewerName.trim(),
    })
  }, [
    deps,
    hasViewerIdentity,
    isAuthenticated,
    roomMode,
    roomState?.isStreaming,
    roomState?.config?.hasPassword,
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
      enrollment: viewerEnrollment.trim() || getOrCreateVisitorId(),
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

    if (!isInstitutional && roomState?.config?.hasPassword && !inputPassword.trim()) {
      setIdentityError('Digite a senha da sala para continuar')
      return
    }

    const finalEnrollment = isInstitutional
      ? normalizedEnrollment
      : (ENROLLMENT_PATTERN.test(normalizedEnrollment)
          ? normalizedEnrollment
          : getOrCreateVisitorId())

    skipAutoIdentityRef.current = false
    setViewerEnrollment(finalEnrollment)
    viewerEnrollmentRef.current = finalEnrollment
    setViewerName(normalizedName)
    viewerNameRef.current = normalizedName
    setIdentityError('')
    setError('')
    setHasViewerIdentity(true)
    hasViewerIdentityRef.current = true

    // Persiste no localStorage para evitar redigitar ao recarregar a página
    try {
      if (isInstitutional) {
        localStorage.setItem(ENROLLMENT_STORAGE_KEY, finalEnrollment)
      }
      localStorage.setItem(NAME_STORAGE_KEY, normalizedName)
    } catch {
      // Ignora erro em modo privado
    }
  }, [inputPassword, roomMode, roomState?.config?.hasPassword, viewerEnrollment, viewerName])

  const exitToIdentityGate = useCallback(() => {
    resetSessionToGate('')
  }, [resetSessionToGate])

  const onViewerEnrollmentChange = useCallback((value: string) => {
    const nextValue = value.toUpperCase().replace(/\s+/g, '')
    setViewerEnrollment(nextValue)
    viewerEnrollmentRef.current = nextValue
    setIdentityError('')
  }, [])

  const onViewerNameChange = useCallback((value: string) => {
    setViewerName(value)
    viewerNameRef.current = value
    setIdentityError('')
  }, [])

  const sendMessage = useCallback(
    (text: string, recipient?: string) => {
      const trimmed = text.trim()
      if (!trimmed) return
      if (roomStateRef.current?.chatPaused) return

      const currentMode: ChatMode = roomStateRef.current?.chatMode ?? 'all'
      const resolvedRecipient = recipient ?? (currentMode === 'direct' ? 'host' : 'all')
      deps.signaling.sendChatMessage(trimmed, resolvedRecipient)
    },
    [deps]
  )

  const toggleHand = useCallback(() => {
    if (!isAuthenticatedRef.current) return
    setIsHandRaised((prev) => !prev)
    deps.signaling.toggleHand((raised) => {
      setIsHandRaised(raised)
    })
  }, [deps])

  const saveCurrentSlide = useCallback((): boolean => {
    const video = videoRef.current
    if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) {
      return false
    }

    const canvas = document.createElement('canvas')
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight

    const ctx = canvas.getContext('2d')
    if (!ctx) return false

    ctx.drawImage(video, 0, 0, canvas.width, canvas.height)

    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    const timestamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`
    const filename = `viewsync-captura-${timestamp}.png`

    const triggerDownload = (href: string, revoke?: boolean) => {
      const link = document.createElement('a')
      link.href = href
      link.download = filename
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      if (revoke) {
        setTimeout(() => URL.revokeObjectURL(href), 1000)
      }
    }

    if (typeof canvas.toBlob === 'function') {
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob)
          triggerDownload(url, true)
        } else {
          triggerDownload(canvas.toDataURL('image/png'))
        }
      }, 'image/png')
    } else {
      triggerDownload(canvas.toDataURL('image/png'))
    }

    return true
  }, [])

  const forcePlay = useCallback(() => {
    const video = videoRef.current
    if (!video) return
    syncVideoToLiveEdge(video)
    video
      .play()
      .then(() => {
        syncVideoToLiveEdge(video)
        setNeedsForcePlay(false)
      })
      .catch(() => setNeedsForcePlay(true))
  }, [])

  const uploadStudentFile = useCallback(
    async (file: File): Promise<StudentUploadResult> => {
      if (!roomStateRef.current?.studentUploadsEnabled) {
        return {
          ok: false,
          error: 'O envio de arquivos está desativado pelo anfitrião no momento.',
        }
      }

      const enrollment =
        (viewerEnrollmentRef.current || viewerEnrollment || '').trim() || getOrCreateVisitorId()
      const studentName = (viewerNameRef.current || viewerName || '').trim() || 'Participante'

      return postStudentUpload({
        serverOrigin,
        enrollment,
        studentName,
        file,
        maxUploadSizeMb,
      })
    },
    [maxUploadSizeMb, serverOrigin, viewerEnrollment, viewerName]
  )

  const toggleFullScreen = useCallback(() => {
    const el = containerRef.current as (HTMLDivElement & {
      webkitRequestFullscreen?: () => Promise<void> | void
    }) | null
    const video = videoRef.current as (HTMLVideoElement & {
      webkitEnterFullscreen?: () => void
      webkitExitFullscreen?: () => void
      webkitDisplayingFullscreen?: boolean
    }) | null
    if (!el || !video) return

    const isIphone = /iPhone|iPod/i.test(navigator.userAgent)
    const lacksContainerFullscreen = !el.requestFullscreen && !el.webkitRequestFullscreen
    if ((isIphone || lacksContainerFullscreen) && video.webkitEnterFullscreen) {
      if (video.webkitDisplayingFullscreen && video.webkitExitFullscreen) {
        video.webkitExitFullscreen()
      } else {
        video.webkitEnterFullscreen()
      }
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
    socketId,
    serverOrigin,
    networkName,
    roomState,
    roomMode,
    chatMode,
    chatPaused,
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
    setIsFullScreen,
    needsForcePlay,
    setNeedsForcePlay,
    videoRef,
    containerRef,
    messages,
    pinnedMessage,
    savedPins,
    unreadChatCount,
    isHandRaised,
    files,
    filesEnabled,
    studentUploadsEnabled,
    maxUploadSizeMb,
    submitViewerIdentity,
    joinRoom,
    leaveRoom: exitToIdentityGate,
    changeIdentity: exitToIdentityGate,
    sendMessage,
    toggleHand,
    saveCurrentSlide,
    uploadStudentFile,
    setChatDrawerOpen,
    clearSavedPins,
    forcePlay,
    toggleFullScreen,
  }
}
