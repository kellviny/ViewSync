import type { RemoteInfo } from 'node:dgram'
import type { EventEmitter } from 'node:events'
import net from 'node:net'
import Bonjour from 'bonjour-service'
import type { Answer } from 'dns-packet'
import multicastDns from 'multicast-dns'

const DEFAULT_HOSTNAME = 'viewsync.local'
const PROBE_TIMEOUT_MS = 1500
const PROBE_RETRY_MS = 500
const MAX_HOSTNAME_ATTEMPTS = 10
const MDNS_RECORD_TTL_SECONDS = 120
const STOP_CALLBACK_TIMEOUT_MS = 400

type BonjourRecordLike = {
  name?: string
  type?: string
  ttl?: number
  data?: unknown
}

type BonjourInternalServer = {
  mdns?: EventEmitter & {
    respond?: (packet: unknown, callback?: (err?: Error | null) => void) => void
  }
  registry?: Record<string, BonjourRecordLike[]>
  register?: (records: BonjourRecordLike | BonjourRecordLike[]) => void
}

type ProbeOutcome = 'free' | 'conflict' | 'aborted'

const normalizeDnsName = (name: string): string =>
  name.trim().toLowerCase().replace(/\.$/, '')

const candidateHostnameForAttempt = (attempt: number): string =>
  attempt <= 1 ? DEFAULT_HOSTNAME : `viewsync-${attempt}.local`

const serviceNameForHostname = (hostname: string): string => {
  if (normalizeDnsName(hostname) === DEFAULT_HOSTNAME) return 'ViewSync'
  const suffix = hostname.replace(/\.local$/i, '').replace(/^viewsync-?/i, '')
  return suffix ? `ViewSync-${suffix}` : 'ViewSync'
}

const isValidIpv4 = (ip: string): boolean => Boolean(ip) && net.isIPv4(ip)

const runWithTimeout = (fn: (done: () => void) => void, timeoutMs: number): Promise<void> =>
  new Promise((resolve) => {
    let settled = false
    const finish = () => {
      if (settled) return
      settled = true
      clearTimeout(timer)
      resolve()
    }
    const timer = setTimeout(finish, timeoutMs)
    timer.unref?.()

    try {
      fn(finish)
    } catch {
      finish()
    }
  })

/**
 * Anuncia o serviço ViewSync via Bonjour (_http._tcp) e responde consultas mDNS
 * A/AAAA para o hostname `.local` escolhido após detecção de colisão na LAN.
 * Operação estritamente best-effort: falhas de rede/porta 5353 nunca derrubam o servidor.
 */
export class MdnsAnnouncer {
  private mdns: multicastDns.MulticastDNS | null = null
  private bonjour: Bonjour | null = null
  private currentIp = ''
  private currentPort = 0
  private hostname = DEFAULT_HOSTNAME
  private stopped = false
  private mdnsFailed = false
  private generation = 0
  private abortActiveProbe: (() => void) | null = null
  private queryHandler: ((query: multicastDns.QueryPacket, rinfo?: RemoteInfo) => void) | null = null

  public getHostname(): string {
    return this.hostname
  }

  public async start(ip: string, port: number): Promise<string> {
    try {
      await this.stop()
      const runGeneration = ++this.generation
      this.stopped = false
      this.mdnsFailed = false
      this.currentIp = ip
      this.currentPort = port
      this.hostname = DEFAULT_HOSTNAME

      this.initMdnsResponder(ip)
      if (this.mdns && !this.mdnsFailed) {
        this.hostname = await this.resolveAvailableHostname(ip, runGeneration)
      }

      if (this.stopped || this.generation !== runGeneration) {
        return this.hostname
      }

      this.attachQueryResponder()
      this.sendHostRecord(this.currentIp, MDNS_RECORD_TTL_SECONDS)
      this.startBonjourPublisher(this.currentPort)
      console.info(`[mDNS] Anunciando http://${this.hostname}:${port} -> ${ip}`)
    } catch (error) {
      // mDNS é best-effort: mantém o servidor operando mesmo se a porta 5353 falhar.
      console.warn('[mDNS] Falha ao iniciar anunciador:', error)
    }

    return this.hostname
  }

  public updateIp(ip: string): void {
    try {
      if (!ip || ip === this.currentIp) return
      const previousIp = this.currentIp

      if (this.stopped) {
        this.currentIp = ip
        return
      }

      if (isValidIpv4(previousIp)) {
        this.sendHostRecord(previousIp, 0)
      }

      if (this.currentPort > 0) {
        void this.start(ip, this.currentPort)
        return
      }

      this.currentIp = ip
      if (isValidIpv4(ip)) {
        this.sendHostRecord(ip, MDNS_RECORD_TTL_SECONDS)
      }

      this.syncBonjourIp(ip)
    } catch (error) {
      // Best-effort: troca de IP nunca deve propagar erro para o servidor.
      console.warn('[mDNS] Falha ao atualizar IP:', error)
    }
  }

  public async stop(): Promise<void> {
    try {
      this.stopped = true
      this.generation += 1
      this.abortActiveProbe?.()
      this.abortActiveProbe = null

      if (isValidIpv4(this.currentIp)) {
        this.sendHostRecord(this.currentIp, 0)
      }

      if (this.mdns && this.queryHandler) {
        try {
          this.mdns.removeListener('query', this.queryHandler)
        } catch {
          /* noop */
        }
      }
      this.queryHandler = null

      const bonjour = this.bonjour
      this.bonjour = null
      if (bonjour) {
        await runWithTimeout((done) => {
          bonjour.unpublishAll(() => done())
        }, STOP_CALLBACK_TIMEOUT_MS)
        await runWithTimeout((done) => {
          bonjour.destroy(() => done())
        }, STOP_CALLBACK_TIMEOUT_MS)
      }

      const mdns = this.mdns
      this.mdns = null
      if (mdns) {
        await runWithTimeout((done) => {
          mdns.destroy(() => done())
        }, STOP_CALLBACK_TIMEOUT_MS)
      }
    } catch {
      this.bonjour = null
      this.mdns = null
      this.queryHandler = null
    }
  }

  private initMdnsResponder(ip: string): void {
    const createInstance = (opts: multicastDns.Options) => {
      const instance = multicastDns(opts)
      instance.on('error', (error) => {
        this.mdnsFailed = true
        console.warn('[mDNS] Erro no socket multicast:', error.message)
      })
      instance.on('warning', () => {
        /* ignora avisos de rede não fatais */
      })
      return instance
    }

    try {
      const baseOpts: multicastDns.Options = {
        reuseAddr: true,
        loopback: true,
      }
      try {
        this.mdns = createInstance(
          isValidIpv4(ip) ? { ...baseOpts, interface: ip } : baseOpts
        )
      } catch {
        this.mdns = createInstance(baseOpts)
      }
    } catch (error) {
      this.mdns = null
      this.mdnsFailed = true
      console.warn('[mDNS] Não foi possível inicializar responder:', error)
    }
  }

  private async resolveAvailableHostname(ownIp: string, runGeneration: number): Promise<string> {
    try {
      for (let attempt = 1; attempt <= MAX_HOSTNAME_ATTEMPTS; attempt += 1) {
        if (this.stopped || this.mdnsFailed || this.generation !== runGeneration) {
          return DEFAULT_HOSTNAME
        }

        const candidate = candidateHostnameForAttempt(attempt)
        const outcome = await this.probeHostname(candidate, ownIp, runGeneration)

        if (outcome === 'free') return candidate
        if (outcome === 'aborted') return candidate
      }
    } catch {
      return DEFAULT_HOSTNAME
    }

    return candidateHostnameForAttempt(MAX_HOSTNAME_ATTEMPTS)
  }

  private probeHostname(
    candidate: string,
    ownIp: string,
    runGeneration: number
  ): Promise<ProbeOutcome> {
    const mdns = this.mdns
    if (!mdns || this.stopped || this.mdnsFailed || this.generation !== runGeneration) {
      return Promise.resolve('aborted')
    }

    const targetName = normalizeDnsName(candidate)

    return new Promise((resolve) => {
      let settled = false
      let retryTimer: ReturnType<typeof setTimeout> | null = null
      let timeoutTimer: ReturnType<typeof setTimeout> | null = null

      const cleanup = () => {
        if (retryTimer) clearTimeout(retryTimer)
        if (timeoutTimer) clearTimeout(timeoutTimer)
        retryTimer = null
        timeoutTimer = null
        try {
          mdns.removeListener('response', onResponse)
          mdns.removeListener('error', onError)
        } catch {
          /* noop */
        }
        if (this.abortActiveProbe === abort) {
          this.abortActiveProbe = null
        }
      }

      const finish = (outcome: ProbeOutcome) => {
        if (settled) return
        settled = true
        cleanup()
        resolve(outcome)
      }

      const abort = () => finish('aborted')

      const onError = () => {
        this.mdnsFailed = true
        finish('aborted')
      }

      const onResponse = (packet: multicastDns.ResponsePacket) => {
        try {
          const records = [...(packet.answers || []), ...(packet.additionals || [])]
          for (const record of records) {
            if (record.type !== 'A') continue
            if (normalizeDnsName(record.name) !== targetName) continue
            if (typeof record.data !== 'string' || !isValidIpv4(record.data)) continue
            if ((record.ttl ?? 1) <= 0) continue

            if (!isValidIpv4(ownIp) || record.data !== ownIp) {
              finish('conflict')
              return
            }
          }
        } catch {
          /* ignora pacote malformado */
        }
      }

      const sendProbeQuery = () => {
        if (settled || this.stopped || this.mdnsFailed || this.generation !== runGeneration) return
        try {
          mdns.query({ questions: [{ name: candidate, type: 'A' }] }, (err) => {
            if (err) {
              this.mdnsFailed = true
              finish('aborted')
            }
          })
        } catch {
          this.mdnsFailed = true
          finish('aborted')
        }
      }

      this.abortActiveProbe = abort
      mdns.on('response', onResponse)
      mdns.once('error', onError)

      sendProbeQuery()
      retryTimer = setTimeout(sendProbeQuery, PROBE_RETRY_MS)
      timeoutTimer = setTimeout(() => finish('free'), PROBE_TIMEOUT_MS)
    })
  }

  private attachQueryResponder(): void {
    try {
      if (!this.mdns || this.mdnsFailed) return

      const handler = (query: multicastDns.QueryPacket, rinfo?: RemoteInfo) => {
        this.handleQuery(query, rinfo)
      }
      this.queryHandler = handler
      this.mdns.on('query', handler)
    } catch {
      /* noop */
    }
  }

  private handleQuery(query: multicastDns.QueryPacket, rinfo?: RemoteInfo): void {
    try {
      if (this.stopped || !this.mdns || !isValidIpv4(this.currentIp)) return

      const targetName = normalizeDnsName(this.hostname)
      const matchingQuestions = (query.questions || []).filter(
        (question) => normalizeDnsName(question.name) === targetName
      )
      if (matchingQuestions.length === 0) return

      const wantsA = matchingQuestions.some(
        (question) => question.type === 'A' || (question.type as string) === 'ANY'
      )
      const wantsAAAA = matchingQuestions.some((question) => question.type === 'AAAA')

      const answers: Answer[] = []
      const additionals: Answer[] = []

      if (wantsA) {
        answers.push({
          name: this.hostname,
          type: 'A',
          ttl: MDNS_RECORD_TTL_SECONDS,
          flush: true,
          data: this.currentIp,
        })
      }

      if (wantsAAAA) {
        // O servidor HTTP escuta apenas em IPv4 (0.0.0.0); NSEC evita espera por timeout AAAA nos clientes.
        answers.push({
          name: this.hostname,
          type: 'NSEC',
          ttl: MDNS_RECORD_TTL_SECONDS,
          flush: true,
          data: {
            nextDomain: this.hostname,
            rrtypes: ['A'],
          },
        })

        if (!wantsA) {
          additionals.push({
            name: this.hostname,
            type: 'A',
            ttl: MDNS_RECORD_TTL_SECONDS,
            flush: true,
            data: this.currentIp,
          })
        }
      }

      if (answers.length === 0) return

      const responsePacket = additionals.length > 0 ? { answers, additionals } : { answers }

      this.mdns.respond(responsePacket, () => {
        /* callback evita erro não tratado no socket UDP */
      })

      if (rinfo?.port && rinfo.port !== 5353) {
        this.mdns.respond(responsePacket, rinfo, () => {
          /* resposta unicast direta para clientes QU */
        })
      }
    } catch {
      /* noop */
    }
  }

  private sendHostRecord(ip: string, ttl: number): void {
    try {
      if (!this.mdns || this.mdnsFailed || !isValidIpv4(ip)) return
      this.mdns.respond(
        [
          {
            name: this.hostname,
            type: 'A',
            ttl,
            flush: true,
            data: ip,
          },
        ],
        () => {
          /* noop */
        }
      )
    } catch {
      /* noop */
    }
  }

  private startBonjourPublisher(port: number): void {
    try {
      const bonjourOpts = {
        reuseAddr: true,
        loopback: true,
        ...(isValidIpv4(this.currentIp) ? { interface: this.currentIp } : {}),
      } as Record<string, unknown>

      const bonjour = new Bonjour(bonjourOpts, (error: unknown) => {
        /* erro assíncrono do Bonjour é ignorado (best-effort) */
        if (error) console.warn('[mDNS] Erro Bonjour:', error)
      })
      this.bonjour = bonjour

      this.hardenBonjourServer(bonjour)

      const service = bonjour.publish({
        name: serviceNameForHostname(this.hostname),
        type: 'http',
        protocol: 'tcp',
        port,
        host: this.hostname,
        probe: false,
        disableIPv6: true,
        txt: { path: '/' },
      })

      service.on('error', () => {
        /* noop */
      })
    } catch {
      this.bonjour = null
    }
  }

  private hardenBonjourServer(bonjour: Bonjour): void {
    try {
      const server = (bonjour as unknown as { server?: BonjourInternalServer }).server
      if (!server) return

      server.mdns?.on?.('error', () => {
        /* bonjour-service não anexa listener 'error' ao socket multicast-dns interno */
      })

      const sanitizeRecords = (records: BonjourRecordLike[]): BonjourRecordLike[] => {
        const seenA = new Set<string>()
        const filtered: BonjourRecordLike[] = []

        for (const rec of records) {
          if (!rec || typeof rec !== 'object') {
            filtered.push(rec)
            continue
          }
          if (rec.type === 'AAAA') continue
          if (rec.type === 'A') {
            if (!isValidIpv4(this.currentIp)) continue
            const key = normalizeDnsName(String(rec.name || ''))
            if (seenA.has(key)) continue
            seenA.add(key)
            filtered.push({ ...rec, data: this.currentIp })
            continue
          }
          filtered.push(rec)
        }

        return filtered
      }

      if (typeof server.register === 'function') {
        const originalRegister = server.register.bind(server)
        server.register = (records) => {
          const normalized = Array.isArray(records) ? sanitizeRecords(records) : sanitizeRecords([records])
          if (normalized.length > 0) {
            originalRegister(normalized)
          }
        }
      }

      if (server.mdns && typeof server.mdns.respond === 'function') {
        const originalRespond = server.mdns.respond.bind(server.mdns)
        server.mdns.respond = (packet, callback) => {
          const payload = Array.isArray(packet) ? sanitizeRecords(packet) : packet
          originalRespond(payload, callback)
        }
      }
    } catch {
      /* noop */
    }
  }

  private syncBonjourIp(ip: string): void {
    try {
      if (!isValidIpv4(ip) || !this.bonjour) return
      const server = (this.bonjour as unknown as { server?: BonjourInternalServer }).server
      const recordsA = server?.registry?.A
      if (!Array.isArray(recordsA)) return

      for (const record of recordsA) {
        record.data = ip
      }
    } catch {
      /* noop */
    }
  }
}
