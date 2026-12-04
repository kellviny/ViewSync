import { Bonjour, type Service } from 'bonjour-service'

const PRIMARY_HOST = 'viewsync.local'
const FALLBACK_HOST = 'viewsync-2.local'
const PRIMARY_NAME = 'ViewSync Classroom'
const FALLBACK_NAME = 'ViewSync Classroom 2'

export class MdnsResponder {
  private bonjour: Bonjour | null = null
  private service: Service | null = null
  private hostname = PRIMARY_HOST
  private active = false
  private currentPort = 3000
  private hasRetriedCollision = false
  private socketBlocked = false
  private probeWatchTimer: ReturnType<typeof setTimeout> | null = null
  private hooksRegistered = false
  private readonly onStateChange?: () => void

  constructor(onStateChange?: () => void) {
    this.onStateChange = onStateChange
  }

  public start(port: number): void {
    this.registerProcessHooks()
    this.stopInternal(false)
    this.currentPort = port
    this.hostname = PRIMARY_HOST
    this.hasRetriedCollision = false
    this.socketBlocked = false
    this.publishWithHost(PRIMARY_HOST, PRIMARY_NAME, port)
  }

  public restart(port: number): void {
    this.stop()
    this.start(port)
  }

  public stop(): void {
    this.stopInternal(true)
  }

  public getHostname(): string {
    return this.hostname
  }

  public isActive(): boolean {
    return this.active
  }

  private registerProcessHooks(): void {
    if (this.hooksRegistered) return
    this.hooksRegistered = true

    process.on('exit', () => {
      this.stop()
    })

    process.on('SIGTERM', () => {
      this.stop()
      process.exit(0)
    })
  }

  private clearProbeTimer(): void {
    if (this.probeWatchTimer !== null) {
      clearTimeout(this.probeWatchTimer)
      this.probeWatchTimer = null
    }
  }

  private stopInternal(notify: boolean): void {
    this.clearProbeTimer()
    const wasActive = this.active
    this.active = false

    const currentService = this.service
    const currentBonjour = this.bonjour
    this.service = null
    this.bonjour = null

    if (currentService) {
      try {
        currentService.removeAllListeners()
        if (typeof currentService.stop === 'function') {
          currentService.stop(() => undefined)
        }
      } catch {
        // Falha ao despublicar mDNS nunca deve interromper o servidor HTTP
      }
    }

    if (currentBonjour) {
      try {
        currentBonjour.unpublishAll(() => {
          try {
            currentBonjour.destroy()
          } catch {
            // Ignora erros de socket já encerrado
          }
        })
      } catch {
        try {
          currentBonjour.destroy()
        } catch {
          // noop
        }
      }
    }

    if (notify && wasActive) {
      this.onStateChange?.()
    }
  }

  private publishWithHost(host: string, serviceName: string, port: number): void {
    try {
      const bonjourInstance = new Bonjour({}, (err: unknown) => {
        this.handleBonjourError(bonjourInstance, err)
      })

      // Captura eventos de erro tanto na instância Bonjour quanto no socket UDP-5353 interno
      const anyBonjour = bonjourInstance as unknown as {
        on?: (event: string, listener: (err: unknown) => void) => void
        server?: {
          mdns?: {
            on?: (event: string, listener: (err: unknown) => void) => void
          }
        }
      }

      anyBonjour.on?.('error', (err: unknown) => {
        this.handleBonjourError(bonjourInstance, err)
      })
      anyBonjour.server?.mdns?.on?.('error', (err: unknown) => {
        this.handleBonjourError(bonjourInstance, err)
      })
      anyBonjour.server?.mdns?.on?.('warning', () => undefined)

      this.bonjour = bonjourInstance
      this.hostname = host
      this.active = true

      const publishedService = bonjourInstance.publish({
        name: serviceName,
        type: 'http',
        port,
        host,
        txt: { app: 'viewsync' },
        disableIPv6: true,
      })

      this.service = publishedService

      publishedService.on('up', () => {
        if (this.service !== publishedService) return
        this.active = true
        this.onStateChange?.()
      })

      publishedService.on('error', (err: unknown) => {
        this.handleServiceError(publishedService, err)
      })

      // bonjour-service desativa o serviço silenciosamente no probe se o nome já estiver em uso na LAN
      this.clearProbeTimer()
      this.probeWatchTimer = setTimeout(() => {
        if (this.service !== publishedService || this.socketBlocked) return
        if (!publishedService.published && !publishedService.activated && !publishedService.destroyed) {
          this.retryCollisionFallback()
        }
      }, 1500)
      this.probeWatchTimer.unref?.()
    } catch (err) {
      this.socketBlocked = true
      this.active = false
      console.warn('[mDNS] Não foi possível iniciar responder mDNS (fallback IP ativo):', err)
      this.onStateChange?.()
    }
  }

  private handleBonjourError(instance: Bonjour, err: unknown): void {
    if (this.bonjour !== instance) return
    const message = err instanceof Error ? err.message : String(err)

    if (/already in use|collision/i.test(message) && !this.hasRetriedCollision) {
      this.retryCollisionFallback()
      return
    }

    this.socketBlocked = true
    this.stopInternal(false)
    console.warn(`[mDNS] UDP 5353 bloqueado ou indisponível (${message}). Usando IP numérico.`)
    this.onStateChange?.()
  }

  private handleServiceError(targetService: Service, err: unknown): void {
    if (this.service !== targetService) return
    const message = err instanceof Error ? err.message : String(err)

    if (!this.hasRetriedCollision && !this.socketBlocked) {
      this.retryCollisionFallback()
      return
    }

    this.active = false
    console.warn(`[mDNS] Erro ao publicar serviço (${message}). Usando IP numérico.`)
    this.onStateChange?.()
  }

  private retryCollisionFallback(): void {
    if (this.hasRetriedCollision || this.socketBlocked) {
      this.active = false
      this.onStateChange?.()
      return
    }

    this.hasRetriedCollision = true
    const port = this.currentPort
    console.warn(`[mDNS] Conflito detectado em ${PRIMARY_HOST}. Tentando ${FALLBACK_HOST}...`)
    this.stopInternal(false)
    this.publishWithHost(FALLBACK_HOST, FALLBACK_NAME, port)
    this.onStateChange?.()
  }
}
