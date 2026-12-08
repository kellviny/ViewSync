import express from 'express'
import { randomUUID } from 'node:crypto'
import { createServer } from 'node:http'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { Server, type Socket } from 'socket.io'
import {
  APP_ROOT,
  HTTP_PORT,
  HTTP_PORT_CANDIDATES,
  IS_PACKAGED,
  RENDERER_DIST,
  RESOURCES_PATH,
  RTC_MAX_PORT,
  RTC_MIN_PORT,
  UPLOADS_DIR,
} from './signaling/config'
import { FileShareManager } from './signaling/FileShareManager'
import { MdnsAnnouncer } from './signaling/mdns'
import {
  getAllNetworkInterfaces,
  getInterfaceSignature,
  getNetworkDetails,
  invalidateSsidCache,
} from './signaling/network'
import { RoomSessionState } from './signaling/RoomSessionState'
import { MediasoupEngine } from './signaling/MediasoupEngine'
import type {
  ChatMessage,
  ChatMode,
  ConnectWebRtcTransportPayload,
  ConsumePayload,
  HostStartStreamPayload,
  ProducePayload,
  ResumePayload,
  SharedFile,
  StudentUpload,
  ViewerJoinPayload,
} from './signaling/types'

const ENROLLMENT_PATTERN = /^(\d{4})(\d{3})([A-Z]{4})(\d{4})$/
const SUSPICIOUS_NAME_PATTERN = /\b(teste|test|asdf|qwerty|admin|usuario|nome|zoado)\b/i
const MAX_CHAT_MESSAGE_LENGTH = 1000
const MAX_STUDENT_UPLOADS_PER_SESSION = 10
const DANGEROUS_UPLOAD_EXTENSIONS = new Set([
  '.exe',
  '.bat',
  '.cmd',
  '.ps1',
  '.vbs',
  '.msi',
  '.scr',
  '.com',
  '.dll',
  '.sh',
  '.jar',
  '.pif',
  '.reg',
  '.hta',
  '.js',
  '.wsf',
])

const getHeaderValue = (req: express.Request, name: string): string => {
  const value = req.headers[name.toLowerCase()]
  if (typeof value === 'string') return value
  if (Array.isArray(value)) return value[0] ?? ''
  return ''
}

const safeDecodeHeader = (value: string): string => {
  if (!value) return ''
  try {
    return decodeURIComponent(value)
  } catch {
    return value
  }
}

const sanitizeUploadFileName = (rawName: string): string =>
  rawName
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/\.\./g, '')
    .replace(/^[/\\]+/, '')
    .replace(/[/\\]/g, '_')
    .replace(/[<>:"|?*]/g, '_')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/^[. ]+/, '')
    .replace(/[. ]+$/, '')

const sanitizePersonNameForFile = (name: string): string => {
  const cleaned = name
    .replace(/[\x00-\x1f\x7f]/g, '')
    .replace(/\.\./g, '')
    .replace(/[/\\<>:"|?*]/g, '_')
    .trim()
    .replace(/\s+/g, '_')
    .replace(/^_+|_+$/g, '')
  return cleaned || 'Participante'
}

const formatLocalDateFolder = (date = new Date()): string => {
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

const resolveUniqueUploadPath = (targetDir: string, baseFileName: string): string => {
  const initialPath = path.join(targetDir, baseFileName)
  if (!fs.existsSync(initialPath)) {
    return initialPath
  }

  const ext = path.extname(baseFileName)
  const stem = ext ? baseFileName.slice(0, -ext.length) : baseFileName
  const shortTimestamp = Date.now().toString(36)
  let candidate = path.join(targetDir, `${stem}_${shortTimestamp}${ext}`)
  let counter = 1
  while (fs.existsSync(candidate)) {
    candidate = path.join(targetDir, `${stem}_${shortTimestamp}_${counter}${ext}`)
    counter += 1
  }
  return candidate
}

const normalizeName = (name: string): string => name.replace(/\s+/g, ' ').trim()

const encodeRfc5987 = (value: string): string =>
  encodeURIComponent(value).replace(/['()*!]/g, (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`)

const isLocalSocket = (socket: Socket): boolean => {
  const addr = socket.handshake.address || ''
  return addr === '127.0.0.1' || addr === '::1' || addr === '::ffff:127.0.0.1'
}

const isValidInstitutionalEnrollment = (input: string): boolean => {
  if (!input) return false
  const match = input.match(ENROLLMENT_PATTERN)
  if (!match) return false

  const enrollmentYear = Number(match[1])
  const currentYear = new Date().getFullYear()
  return enrollmentYear >= 1900 && enrollmentYear <= currentYear
}

const isValidName = (input: string): boolean => {
  if (input.length < 3) return false
  if (!/^[A-Za-zÀ-ÖØ-öø-ÿ' -]+$/.test(input)) return false
  if (!/[AEIOUaeiouÀ-ÖØ-öø-ÿ]/.test(input)) return false
  if (/(.)\1{3,}/.test(input)) return false
  if (SUSPICIOUS_NAME_PATTERN.test(input)) return false
  return true
}

// Quando o processo principal morre, o canal IPC do fork fecha. Sem isto o
// servidor vira órfão segurando a porta 3000, e a instância seguinte não
// consegue subir — era a causa do app ficar "conectando" após um reinício.
process.on('disconnect', () => process.exit(0))

const listenWithFallback = (
  server: ReturnType<typeof createServer>,
  candidates: readonly number[]
): Promise<number> => {
  return new Promise((resolve, reject) => {
    const tryPort = (index: number) => {
      if (index >= candidates.length) {
        reject(new Error(`Nenhuma porta disponível: ${candidates.join(', ')}`))
        return
      }
      const port = candidates[index]
      const onError = (err: NodeJS.ErrnoException) => {
        server.off('listening', onListening)
        if (err.code === 'EADDRINUSE' && index + 1 < candidates.length) {
          console.warn(`[HTTP] Porta ${port} em uso, tentando ${candidates[index + 1]}...`)
          tryPort(index + 1)
          return
        }
        reject(err)
      }
      const onListening = () => {
        server.off('error', onError)
        resolve(port)
      }
      server.once('error', onError)
      server.once('listening', onListening)
      server.listen(port, '0.0.0.0')
    }

    tryPort(0)
  })
}

const startServer = async () => {
  const mediasoupEngine = new MediasoupEngine()
  const roomSessionState = new RoomSessionState()
  const fileShareManager = new FileShareManager()
  const mdns = new MdnsAnnouncer()

  await mediasoupEngine.initialize(RTC_MIN_PORT, RTC_MAX_PORT)
  void getNetworkDetails().catch(() => undefined)

  const shutdown = () => {
    void mdns.stop().finally(() => process.exit(0))
  }
  process.removeAllListeners('disconnect')
  process.on('disconnect', shutdown)
  process.on('SIGTERM', shutdown)
  process.on('SIGINT', shutdown)

  const expressApp = express()
  const httpServer = createServer(expressApp)

  const io = new Server(httpServer, {
    cors: { origin: '*' },
    perMessageDeflate: false,
    maxHttpBufferSize: 1e7,
  })

  const canActAsHost = (socket: Socket): boolean => {
    if (roomSessionState.isHostSocket(socket.id)) return true
    return (
      !roomSessionState.buildPublicState().isStreaming &&
      isLocalSocket(socket) &&
      !roomSessionState.getViewerIdentity(socket.id) &&
      !roomSessionState.isAdminSocket(socket.id)
    )
  }

  const canModerate = (socket: Socket): boolean =>
    canActAsHost(socket) || roomSessionState.isAdminSocket(socket.id)

  const buildFilesPayloadForSocket = (socket: Socket) => {
    const enabled = roomSessionState.getFilesEnabled()
    return {
      enabled,
      files: enabled || canModerate(socket) ? fileShareManager.listFiles() : [],
    }
  }

  const broadcastFilesUpdate = () => {
    const enabled = roomSessionState.getFilesEnabled()
    const files = fileShareManager.listFiles()
    if (enabled) {
      io.emit('files:update', { enabled: true, files })
      return
    }
    for (const clientSocket of io.sockets.sockets.values()) {
      clientSocket.emit('files:update', {
        enabled: false,
        files: canModerate(clientSocket) ? files : [],
      })
    }
  }

  const emitUploadsUpdate = () => {
    const uploads = roomSessionState.getStudentUploads()
    for (const clientSocket of io.sockets.sockets.values()) {
      if (canModerate(clientSocket)) {
        clientSocket.emit('uploads:update', uploads)
      }
    }
  }

  // Rotas de arquivos devem ser registradas antes do fallback estático/wildcard ('*')
  expressApp.get('/api/files', (_req, res) => {
    const enabled = roomSessionState.getFilesEnabled()
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Cache-Control', 'no-store')
    res.json({
      enabled,
      files: enabled ? fileShareManager.listFiles() : [],
    })
  })

  expressApp.get('/api/files/:id', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    if (!roomSessionState.getFilesEnabled()) {
      res.status(403).json({ error: 'Compartilhamento de arquivos desativado.' })
      return
    }

    const entry = fileShareManager.getFile(req.params.id)
    if (!entry || !fs.existsSync(entry.filePath)) {
      res.status(404).json({ error: 'Arquivo não encontrado.' })
      return
    }

    let fileSize = entry.meta.size
    try {
      const stats = fs.statSync(entry.filePath)
      if (!stats.isFile()) {
        res.status(404).json({ error: 'Arquivo não encontrado.' })
        return
      }
      fileSize = stats.size
    } catch {
      res.status(404).json({ error: 'Arquivo não encontrado.' })
      return
    }

    fileShareManager.incrementDownload(entry.meta.id)
    broadcastFilesUpdate()

    const fallbackName = entry.meta.name.replace(/[^\x20-\x7E]/g, '_').replace(/["\\;]/g, '_')
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="${fallbackName}"; filename*=UTF-8''${encodeRfc5987(entry.meta.name)}`
    )
    res.setHeader('Content-Type', entry.meta.mimeType || 'application/octet-stream')
    res.setHeader('Content-Length', String(fileSize))

    const stream = fs.createReadStream(entry.filePath)
    stream.on('error', (err) => {
      console.error('[Files] Erro ao ler arquivo para download:', err)
      if (!res.headersSent) {
        res.status(500).json({ error: 'Erro ao ler arquivo.' })
      } else {
        res.destroy()
      }
    })
    res.on('close', () => {
      if (!stream.destroyed) {
        stream.destroy()
      }
    })
    stream.pipe(res)
  })

  const pendingUploadsByEnrollment = new Map<string, number>()

  expressApp.options('/api/student-upload', (_req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, x-enrollment, x-student-name, x-file-name'
    )
    res.status(204).end()
  })

  expressApp.post('/api/student-upload', (req, res) => {
    res.setHeader('Access-Control-Allow-Origin', '*')
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, x-enrollment, x-student-name, x-file-name'
    )

    if (!roomSessionState.isStudentUploadsEnabled()) {
      res.status(403).json({ error: 'O envio de arquivos pelos alunos está desativado.' })
      return
    }

    const enrollment = getHeaderValue(req, 'x-enrollment').trim().toUpperCase()
    const rawStudentName = safeDecodeHeader(getHeaderValue(req, 'x-student-name'))
    const rawFileName = safeDecodeHeader(getHeaderValue(req, 'x-file-name'))

    if (
      !enrollment ||
      !roomSessionState.hasKnownViewer(enrollment) ||
      roomSessionState.isViewerKicked(enrollment)
    ) {
      res.status(401).json({ error: 'Aluno não autenticado na sala.' })
      return
    }

    const knownViewer = roomSessionState.getKnownViewer(enrollment)
    const studentName = normalizeName(rawStudentName) || knownViewer?.name || enrollment

    const currentCount =
      roomSessionState.getUploadCountForEnrollment(enrollment) +
      (pendingUploadsByEnrollment.get(enrollment) ?? 0)
    if (currentCount >= MAX_STUDENT_UPLOADS_PER_SESSION) {
      res.status(429).json({
        error: `Limite de ${MAX_STUDENT_UPLOADS_PER_SESSION} entregas por aluno atingido nesta sessão.`,
      })
      return
    }

    const cleanedInputName = rawFileName
      .replace(/[\x00-\x1f\x7f]/g, '')
      .trim()
      .replace(/[. ]+$/, '')
    const rawExt = path.extname(cleanedInputName).toLowerCase()
    if (DANGEROUS_UPLOAD_EXTENSIONS.has(rawExt)) {
      res.status(400).json({ error: `Extensão de arquivo não permitida (${rawExt}).` })
      return
    }

    const sanitizedFileName = sanitizeUploadFileName(cleanedInputName)
    if (!sanitizedFileName) {
      res.status(400).json({ error: 'Nome de arquivo inválido.' })
      return
    }

    const sanitizedExt = path.extname(sanitizedFileName).toLowerCase()
    if (DANGEROUS_UPLOAD_EXTENSIONS.has(sanitizedExt)) {
      res.status(400).json({ error: `Extensão de arquivo não permitida (${sanitizedExt}).` })
      return
    }

    const maxMb = roomSessionState.getMaxUploadSizeMb()
    const maxBytes = maxMb * 1024 * 1024
    const contentLengthHeader = getHeaderValue(req, 'content-length')
    if (contentLengthHeader) {
      const declaredLength = Number(contentLengthHeader)
      if (Number.isFinite(declaredLength) && declaredLength > maxBytes) {
        res.setHeader('Connection', 'close')
        res.status(413).json({ error: `Arquivo excede o limite de ${maxMb} MB` })
        return
      }
    }

    const uploadsBaseDir =
      UPLOADS_DIR || path.join(os.homedir(), 'Documents', 'ViewSync', 'Entregas')
    const targetDir = path.join(uploadsBaseDir, formatLocalDateFolder())

    try {
      fs.mkdirSync(targetDir, { recursive: true })
    } catch (err) {
      console.error('[StudentUpload] Erro ao criar diretório de entregas:', err)
      res.status(500).json({ error: 'Não foi possível preparar a pasta de entregas.' })
      return
    }

    const safeEnrollment = enrollment.replace(/[^A-Z0-9_-]/g, '_') || 'ALUNO'
    const safeStudentName = sanitizePersonNameForFile(studentName)
    const composedName = `${safeEnrollment}_${safeStudentName}_${sanitizedFileName}`
    const targetPath = resolveUniqueUploadPath(targetDir, composedName)

    pendingUploadsByEnrollment.set(
      enrollment,
      (pendingUploadsByEnrollment.get(enrollment) ?? 0) + 1
    )

    let settled = false
    let requestEnded = false
    let receivedBytes = 0
    const writeStream = fs.createWriteStream(targetPath, { flags: 'wx' })

    const releasePending = () => {
      const next = (pendingUploadsByEnrollment.get(enrollment) ?? 1) - 1
      if (next <= 0) {
        pendingUploadsByEnrollment.delete(enrollment)
      } else {
        pendingUploadsByEnrollment.set(enrollment, next)
      }
    }

    const cleanupPartialFile = () => {
      try {
        if (fs.existsSync(targetPath)) {
          fs.unlinkSync(targetPath)
        }
      } catch {
        /* noop */
      }
    }

    const detachRequestListeners = () => {
      req.off('data', onData)
      req.off('end', onEnd)
      req.off('aborted', onReqAborted)
      req.off('close', onReqClose)
    }

    const failUpload = (statusCode?: number, errorMsg?: string) => {
      if (settled) return
      settled = true
      detachRequestListeners()
      releasePending()

      const finalizeFailure = () => {
        cleanupPartialFile()
        if (statusCode && errorMsg && !res.headersSent) {
          if (statusCode === 413) {
            res.setHeader('Connection', 'close')
          }
          res.status(statusCode).json({ error: errorMsg })
        }
      }

      if (writeStream.closed) {
        finalizeFailure()
        return
      }

      writeStream.once('close', finalizeFailure)
      writeStream.destroy()
    }

    const onData = (chunk: Buffer) => {
      if (settled) return
      receivedBytes += chunk.length
      if (receivedBytes > maxBytes) {
        failUpload(413, `Arquivo excede o limite de ${maxMb} MB`)
        return
      }
      if (!writeStream.write(chunk)) {
        req.pause()
      }
    }

    const onEnd = () => {
      if (settled) return
      requestEnded = true
      writeStream.end()
    }

    const onReqError = () => {
      failUpload(400, 'Erro ao receber dados do arquivo.')
    }

    const onReqAborted = () => {
      failUpload()
    }

    const onReqClose = () => {
      if (!requestEnded && !settled) {
        failUpload()
      }
    }

    writeStream.on('drain', () => {
      if (!settled) req.resume()
    })

    writeStream.on('error', (err) => {
      console.error('[StudentUpload] Erro ao gravar entrega:', err)
      failUpload(500, 'Erro ao salvar o arquivo no servidor.')
    })

    writeStream.on('finish', () => {
      if (settled || !requestEnded) return
      settled = true
      detachRequestListeners()
      releasePending()

      const upload: StudentUpload = {
        id: randomUUID(),
        enrollment,
        studentName,
        fileName: sanitizedFileName,
        savedPath: targetPath,
        size: receivedBytes,
        uploadedAt: Date.now(),
      }

      roomSessionState.addStudentUpload(upload)
      roomSessionState.recordInteraction(enrollment)
      emitUploadsUpdate()
      broadcastState()

      if (!res.headersSent) {
        res.status(200).json({ ok: true, upload })
      }
    })

    req.on('data', onData)
    req.on('end', onEnd)
    req.on('error', onReqError)
    req.on('aborted', onReqAborted)
    req.on('close', onReqClose)
  })

  if (IS_PACKAGED) {
    // Produção: serve o viewer buildado que está dentro do bundle do app
    const viewerPath = path.join(RESOURCES_PATH, 'viewer')
    expressApp.get('/admin', (_req, res) => res.sendFile(path.join(viewerPath, 'admin.html')))
    expressApp.get('/admin/', (_req, res) => res.sendFile(path.join(viewerPath, 'admin.html')))
    expressApp.use(express.static(viewerPath, { extensions: ['html'] }))
  } else {
    // Dev: o viewer-web/out pode não existir ainda (não buildado).
    // Verifica se existe; se existir, serve estático. Caso contrário, faz proxy
    // para o Vite dev server do viewer-web (porta 5174) se estiver rodando,
    // ou redireciona para a porta padrão do Next.js (3001).
    const outPath = path.join(APP_ROOT, '../viewer-web/out')
    if (fs.existsSync(outPath)) {
      const setHeaders = (res: express.Response, filePath: string) => {
        if (filePath.endsWith('.html')) {
          res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate')
          res.setHeader('Pragma', 'no-cache')
          res.setHeader('Expires', '0')
        }
      }

      expressApp.get('/admin', (_req, res) => {
        setHeaders(res, 'admin.html')
        res.sendFile(path.join(outPath, 'admin.html'))
      })
      expressApp.get('/admin/', (_req, res) => {
        setHeaders(res, 'admin.html')
        res.sendFile(path.join(outPath, 'admin.html'))
      })
      expressApp.get('/', (_req, res) => {
        setHeaders(res, 'index.html')
        res.sendFile(path.join(outPath, 'index.html'))
      })
      expressApp.use(express.static(outPath, { extensions: ['html'], setHeaders }))
    } else {
      // Viewer não buildado em dev: exibe mensagem amigável
      expressApp.get('*', (_req, res) => {
        res.send(`
          <!DOCTYPE html>
          <html lang="pt-BR">
          <head><meta charset="UTF-8"><title>ViewSync</title>
          <style>body{font-family:monospace;background:#0a0a0f;color:#a0a0b0;display:flex;align-items:center;justify-content:center;height:100vh;margin:0;flex-direction:column;gap:16px;}</style>
          </head>
          <body>
            <p style="color:#6366F1;font-size:1.2em;font-weight:bold;">ViewSync</p>
            <p>Viewer web não buildado. Rode em outro terminal:</p>
            <pre style="background:#111;padding:12px;border-radius:8px;color:#22D3EE;">cd apps/viewer-web && npm run build</pre>
            <p style="font-size:0.8em;color:#555;">Ou acesse o Next.js diretamente se estiver rodando.</p>
          </body>
          </html>
        `)
      })
    }
  }
  expressApp.use('/studio', express.static(RENDERER_DIST))

  const STATE_BROADCAST_COALESCE_MS = 120
  let broadcastTimer: ReturnType<typeof setTimeout> | null = null

  const broadcastStateImmediate = () => {
    if (broadcastTimer) {
      clearTimeout(broadcastTimer)
      broadcastTimer = null
    }
    const state = roomSessionState.buildPublicState()
    io.emit('room:state_update', state)
  }

  const broadcastState = () => {
    if (broadcastTimer) return
    broadcastTimer = setTimeout(() => {
      broadcastTimer = null
      const state = roomSessionState.buildPublicState()
      io.emit('room:state_update', state)
    }, STATE_BROADCAST_COALESCE_MS)
    broadcastTimer.unref?.()
  }

  let currentNet: { ip: string; network: string } = await getNetworkDetails()
  let activePort = HTTP_PORT

  const buildServerInfo = () => {
    const hostname = mdns.getHostname()
    return {
      ip: currentNet.ip,
      network: currentNet.network,
      port: activePort,
      hostname,
      mdnsUrl: `http://${hostname}:${activePort}`,
      ipUrl: `http://${currentNet.ip}:${activePort}`,
      interfaces: getAllNetworkInterfaces(),
      adminToken: roomSessionState.getAdminToken(),
    }
  }

  io.on('connection', async (socket) => {
    roomSessionState.onSocketConnected(socket.id)

    socket.emit('server:info', buildServerInfo())
    broadcastState()

    socket.on('disconnect', () => {
      const identity = roomSessionState.getViewerIdentity(socket.id)
      if (identity) {
        console.info(
          `[Viewer saiu] matrícula=${identity.enrollment} nome="${identity.name}" socket=${socket.id}`
        )
      }
      const wasHost = roomSessionState.isHostSocket(socket.id)

      mediasoupEngine.cleanupSocket(socket.id)
      roomSessionState.onSocketDisconnect(socket.id)
      if (wasHost) {
        fileShareManager.clear()
        broadcastFilesUpdate()
      }
      broadcastState()
    })

    // Permite ao host repedir os dados da sala a qualquer momento — cobre
    // reconexão e qualquer corrida entre o 'connection' do servidor e o
    // registro do listener no renderer.
    socket.on('host:request_info', () => {
      socket.emit('server:info', buildServerInfo())
      if (canActAsHost(socket)) {
        socket.emit('chat:history', roomSessionState.getAllMessages())
        socket.emit('files:update', buildFilesPayloadForSocket(socket))
        socket.emit('uploads:update', roomSessionState.getStudentUploads())
      }
    })

    socket.on('host:start_stream', (payload: HostStartStreamPayload, callback?: (res: { adminToken: string }) => void) => {
      roomSessionState.onHostStartStream(socket.id, payload)
      if (callback) {
        callback({ adminToken: roomSessionState.getAdminToken() })
      }
      socket.emit('chat:history', roomSessionState.getAllMessages())
      socket.emit('files:update', buildFilesPayloadForSocket(socket))
      socket.emit('uploads:update', roomSessionState.getStudentUploads())
      broadcastStateImmediate()
    })

    socket.on('host:stop_stream', () => {
      const stopResult = roomSessionState.onHostStopStream(socket.id)
      if (stopResult) {
        fileShareManager.clear()
        if (stopResult.report) {
          socket.emit('host:stream_report', stopResult.report)
        }
        // resetRoom() gera um adminToken novo: sem reemitir, o host ficaria
        // com o token antigo (ou nenhum) até reconectar.
        io.emit('server:info', buildServerInfo())
        socket.emit('uploads:update', roomSessionState.getStudentUploads())
        broadcastFilesUpdate()
        broadcastStateImmediate()
      }
    })

    socket.on('host:set_room_mode', (mode: 'normal' | 'institutional') => {
      if (mode !== 'normal' && mode !== 'institutional') return
      if (!roomSessionState.isHostSocket(socket.id) && roomSessionState.buildPublicState().isStreaming) {
        return
      }
      roomSessionState.setRoomMode(mode)
      broadcastStateImmediate()
    })

    socket.on('host:set_network', (payload: { ip: string; network: string }) => {
      // Allow only if we are not streaming
      if (roomSessionState.buildPublicState().isStreaming) return
      currentNet = payload
      mdns.updateIp(currentNet.ip)
      io.emit('server:info', buildServerInfo())
    })

    // ── Moderação de Sala (Host ou Admin autenticado) ──
    socket.on('host:set_room_locked', (payload: { locked?: boolean } | boolean) => {
      if (!canModerate(socket)) return
      const locked = typeof payload === 'boolean' ? payload : payload?.locked
      if (locked === undefined) return
      roomSessionState.setRoomLocked(Boolean(locked))
      broadcastStateImmediate()
    })

    socket.on('host:kick_viewer', (payload: { enrollment?: string } | string) => {
      if (!canModerate(socket)) return
      const rawEnrollment = typeof payload === 'string' ? payload : payload?.enrollment
      const enrollment = typeof rawEnrollment === 'string' ? rawEnrollment.trim().toUpperCase() : ''
      if (!enrollment) return

      const socketIds = roomSessionState.kickViewer(enrollment)
      for (const sid of socketIds) {
        mediasoupEngine.cleanupSocket(sid)
        const targetSocket = io.sockets.sockets.get(sid)
        if (targetSocket) {
          targetSocket.emit('viewer:kicked', 'Você foi removido da sala pelo professor.')
          targetSocket.disconnect(true)
        }
      }
      broadcastStateImmediate()
    })

    socket.on('admin:join', (payload: { token?: string }, callback?: (res: unknown) => void) => {
      if (payload?.token && roomSessionState.getAdminToken() === payload.token) {
        roomSessionState.registerAdminSocket(socket.id)
        const messages = roomSessionState.getAllMessages()
        const filesPayload = buildFilesPayloadForSocket(socket)
        const uploads = roomSessionState.getStudentUploads()
        if (typeof callback === 'function') {
          callback({
            success: true,
            state: roomSessionState.buildPublicState(),
            messages,
            files: filesPayload,
            uploads,
          })
        }
        socket.emit('chat:history', messages)
        socket.emit('files:update', filesPayload)
        socket.emit('uploads:update', uploads)
      } else if (typeof callback === 'function') {
        callback({ success: false, error: 'Token inválido ou sala não iniciada.' })
      }
    })

    socket.on('viewer:join', (payload: ViewerJoinPayload) => {
      const rawEnrollment = payload.viewerEnrollment?.trim().toUpperCase() || ''
      const name = normalizeName(payload.viewerName || '')
      const roomMode = roomSessionState.getRoomMode()

      let enrollment = rawEnrollment
      if (roomMode === 'institutional') {
        if (!isValidInstitutionalEnrollment(enrollment)) {
          socket.emit('error', 'Matrícula inválida. Use o padrão AAAA999LLLL9999.')
          return
        }
      } else {
        if (!enrollment) {
          enrollment = `VIS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
        } else if (!enrollment.startsWith('VIS-') && !isValidInstitutionalEnrollment(enrollment)) {
          enrollment = `VIS-${Math.random().toString(36).substring(2, 8).toUpperCase()}`
        }
      }

      if (
        roomSessionState.isRoomLocked() &&
        (!roomSessionState.hasKnownViewer(enrollment) || roomSessionState.isViewerKicked(enrollment))
      ) {
        socket.emit('error', 'A sala está trancada pelo professor.')
        return
      }

      if (!isValidName(name)) {
        socket.emit('error', 'Nome inválido. Informe seu nome real para continuar.')
        return
      }

      if (roomMode !== 'institutional' && !roomSessionState.isViewerAuthorized(payload)) {
        socket.emit('error', 'Senha incorreta.')
        return
      }

      roomSessionState.registerViewerIdentity(socket.id, enrollment, name)

      console.info(
        `[Viewer entrou] matrícula=${enrollment} nome="${name}" socket=${socket.id}`
      )

      socket.emit('viewer:authorized')
      socket.emit('chat:history', roomSessionState.getMessagesForViewer(enrollment))
      socket.emit('files:update', buildFilesPayloadForSocket(socket))
      broadcastState()
    })

    socket.on('viewer:visibility_change', async (isVisible) => {
      if (roomSessionState.isHostSocket(socket.id)) return

      try {
        roomSessionState.setViewerVisibility(socket.id, Boolean(isVisible))
        await mediasoupEngine.syncViewerVisibility(socket.id, Boolean(isVisible))
        broadcastState()
      } catch {}
    })

    // ── Chat Duplo (Público e Privado) ──
    socket.on(
      'chat:send',
      (
        payload: { text?: string; recipient?: string },
        callback?: (res: { ok: boolean; error?: string; message?: ChatMessage }) => void
      ) => {
        if (!payload || typeof payload.text !== 'string') return

        const text = payload.text.trim()
        if (!text) return

        if (text.length > MAX_CHAT_MESSAGE_LENGTH) {
          const errorMsg = `A mensagem deve ter no máximo ${MAX_CHAT_MESSAGE_LENGTH} caracteres.`
          socket.emit('error', errorMsg)
          if (typeof callback === 'function') callback({ ok: false, error: errorMsg })
          return
        }

        let senderId: string
        let senderName: string
        let senderRole: 'host' | 'student'
        let recipient: string

        if (canModerate(socket)) {
          senderRole = 'host'
          senderId = 'host'
          senderName = canActAsHost(socket) ? 'Professor' : 'Moderador'
          const rawRecipient = typeof payload.recipient === 'string' ? payload.recipient.trim() : 'all'
          recipient = rawRecipient || 'all'
        } else {
          const identity = roomSessionState.getViewerIdentity(socket.id)
          if (!identity) return

          senderRole = 'student'
          senderId = identity.enrollment
          senderName = identity.name

          const rawRecipient = typeof payload.recipient === 'string' ? payload.recipient.trim() : 'all'
          const requestedRecipient = rawRecipient === 'host' ? 'host' : 'all'

          if (requestedRecipient === 'all' && roomSessionState.isChatPaused()) {
            const errorMsg = 'O chat público está pausado pelo professor.'
            socket.emit('error', errorMsg)
            if (typeof callback === 'function') callback({ ok: false, error: errorMsg })
            return
          }

          recipient = roomSessionState.getChatMode() === 'direct' ? 'host' : requestedRecipient
        }

        const msg = roomSessionState.addChatMessage({
          senderId,
          senderName,
          senderRole,
          recipient,
          text,
        })

        if (senderRole === 'student') {
          roomSessionState.recordInteraction(senderId)
        }

        if (typeof callback === 'function') {
          callback({ ok: true, message: msg })
        }

        if (recipient === 'all') {
          io.emit('chat:message', msg)
          if (senderRole === 'student') {
            broadcastState()
          }
          return
        }

        // Mensagem privada: entrega estritamente ao remetente (e suas abas), host, admins e destinatário
        const targetSockets = new Set<string>([socket.id])
        const hostId = roomSessionState.getHostId()
        if (hostId) {
          targetSockets.add(hostId)
        }
        for (const adminSocketId of roomSessionState.getAdminSockets()) {
          targetSockets.add(adminSocketId)
        }

        const studentEnrollment = senderRole === 'student' ? senderId : recipient
        for (const studentSocketId of roomSessionState.getSocketsForEnrollment(studentEnrollment)) {
          targetSockets.add(studentSocketId)
        }

        for (const targetSocketId of targetSockets) {
          io.to(targetSocketId).emit('chat:message', msg)
        }

        if (senderRole === 'student') {
          broadcastState()
        }
      }
    )

    socket.on('chat:pin', (payload: string | null | { messageId?: string | null }) => {
      if (!canModerate(socket)) return
      const messageId =
        typeof payload === 'string' || payload === null ? payload : payload?.messageId

      if (messageId === null) {
        const currentPinnedId = roomSessionState.getPinnedMessageId()
        if (currentPinnedId) {
          roomSessionState.togglePinMessage(currentPinnedId)
          broadcastState()
        }
        return
      }

      if (typeof messageId !== 'string' || !messageId) return
      roomSessionState.togglePinMessage(messageId)
      broadcastState()
    })

    socket.on('chat:clear', () => {
      if (!canModerate(socket)) return
      roomSessionState.clearChat()
      io.emit('chat:cleared')
      broadcastState()
    })

    socket.on('chat:set_mode', (payload: ChatMode | { mode?: ChatMode }) => {
      if (!canModerate(socket)) return
      const mode = typeof payload === 'string' ? payload : payload?.mode
      if (mode !== 'all' && mode !== 'direct') return
      roomSessionState.setChatMode(mode)
      broadcastStateImmediate()
    })

    socket.on('chat:set_paused', (payload: boolean | { paused?: boolean }) => {
      if (!canModerate(socket)) return
      const paused = typeof payload === 'boolean' ? payload : payload?.paused
      if (typeof paused !== 'boolean') return
      roomSessionState.setChatPaused(paused)
      broadcastStateImmediate()
    })

    // ── Fila de Mão Levantada ──
    socket.on('hand:toggle', (callback?: (res: { raised: boolean }) => void) => {
      const identity = roomSessionState.getViewerIdentity(socket.id)
      if (!identity) return
      const raised = roomSessionState.toggleHand(identity.enrollment)
      roomSessionState.recordInteraction(identity.enrollment)
      if (typeof callback === 'function') {
        callback({ raised })
      }
      broadcastState()
    })

    socket.on('hand:lower', (payload: string | { enrollment?: string }) => {
      if (!canModerate(socket)) return
      const enrollment = typeof payload === 'string' ? payload : payload?.enrollment
      if (typeof enrollment !== 'string' || !enrollment) return
      roomSessionState.lowerHand(enrollment)
      broadcastState()
    })

    socket.on('hand:lower_all', () => {
      if (!canModerate(socket)) return
      roomSessionState.lowerAllHands()
      broadcastState()
    })

    // ── Compartilhamento de Arquivos (apenas host) ──
    socket.on(
      'host:add_file',
      (
        payload: { filePath?: string } | string,
        callback?: (res: { file: SharedFile | null }) => void
      ) => {
        if (!canActAsHost(socket)) return
        const filePath = typeof payload === 'string' ? payload : payload?.filePath
        if (typeof filePath !== 'string' || !filePath) {
          if (typeof callback === 'function') callback({ file: null })
          return
        }
        const file = fileShareManager.addFile(filePath)
        if (typeof callback === 'function') {
          callback({ file })
        }
        if (!file) return
        broadcastFilesUpdate()
        broadcastState()
      }
    )

    socket.on('host:remove_file', (payload: { fileId?: string; id?: string } | string) => {
      if (!canActAsHost(socket)) return
      const fileId = typeof payload === 'string' ? payload : payload?.fileId ?? payload?.id
      if (typeof fileId !== 'string' || !fileId) return
      const removed = fileShareManager.removeFile(fileId)
      if (!removed) return
      broadcastFilesUpdate()
      broadcastState()
    })

    socket.on('host:set_files_enabled', (payload: { enabled?: boolean } | boolean) => {
      if (!canActAsHost(socket)) return
      const enabled = typeof payload === 'boolean' ? payload : payload?.enabled
      if (typeof enabled !== 'boolean') return
      roomSessionState.setFilesEnabled(enabled)
      broadcastFilesUpdate()
      broadcastStateImmediate()
    })

    // ── Entregas de Arquivos dos Alunos (Host ou Admin autenticado) ──
    socket.on(
      'host:set_student_uploads_enabled',
      (payload: { enabled?: boolean } | boolean) => {
        if (!canModerate(socket)) return
        const enabled = typeof payload === 'boolean' ? payload : payload?.enabled
        if (typeof enabled !== 'boolean') return
        roomSessionState.setStudentUploadsEnabled(enabled)
        broadcastStateImmediate()
      }
    )

    socket.on('host:set_max_upload_size', (payload: { maxMb?: number } | number) => {
      if (!canModerate(socket)) return
      const maxMb = typeof payload === 'number' ? payload : payload?.maxMb
      if (typeof maxMb !== 'number' || !Number.isFinite(maxMb)) return
      roomSessionState.setMaxUploadSizeMb(maxMb)
      broadcastState()
    })

    socket.on('mediasoup:getRouterRtpCapabilities', (callback) =>
      callback(mediasoupEngine.getRouterRtpCapabilities())
    )

    socket.on('mediasoup:createWebRtcTransport', async (_: { direction?: string }, callback) => {
      const transport = await mediasoupEngine.createWebRtcTransport(currentNet.ip, socket.id)
      if (socket.disconnected) {
        mediasoupEngine.cleanupSocket(socket.id)
        return
      }
      callback({
        id: transport.id,
        iceParameters: transport.iceParameters,
        iceCandidates: transport.iceCandidates,
        dtlsParameters: transport.dtlsParameters,
      })
    })

    socket.on('mediasoup:connectWebRtcTransport', async (
      payload: ConnectWebRtcTransportPayload,
      callback: () => void
    ) => {
      await mediasoupEngine.connectWebRtcTransport(payload)
      callback()
    })

    socket.on('mediasoup:produce', async (
      payload: ProducePayload,
      callback: (p: { id: string }) => void
    ) => {
      const producerId = await mediasoupEngine.produce(payload)
      if (!producerId) return

      callback({ id: producerId })
      socket.broadcast.emit('mediasoup:newProducer', { producerId })
    })

    socket.on('mediasoup:consume', async (
      payload: ConsumePayload,
      callback: (p: object) => void
    ) => {
      const consumer = await mediasoupEngine.consume(socket.id, payload)
      if (!consumer) return
      if (socket.disconnected) {
        mediasoupEngine.cleanupSocket(socket.id)
        return
      }
      callback(consumer)
    })

    socket.on('mediasoup:resume', async (
      payload: ResumePayload,
      callback: () => void
    ) => {
      await mediasoupEngine.resume(payload)
      callback()
    })
  })

  // ── Monitor Contínuo de Mudança de Rede (Wi-Fi / Ethernet / IP) ──
  // O tick é barato: compara apenas a assinatura das interfaces IPv4 vinda do
  // `os` (sem spawn de processo). O SSID — que no macOS/Windows exige executar
  // um binário do sistema — só é reconsultado quando a assinatura muda ou a
  // cada SSID_RECHECK_TICKS ticks, para pegar troca de Wi-Fi que mantém o IP.
  const NETWORK_TICK_MS = 2000
  const SSID_RECHECK_TICKS = 5 // ~10s

  let lastSignature = getInterfaceSignature()
  let ticksSinceSsidCheck = 0
  let networkTickBusy = false

  const emitNetwork = () => {
    io.emit('server:info', buildServerInfo())
  }

  setInterval(async () => {
    if (networkTickBusy) return
    networkTickBusy = true

    try {
      if (roomSessionState.buildPublicState().isStreaming) return

      const signature = getInterfaceSignature()
      const signatureChanged = signature !== lastSignature
      ticksSinceSsidCheck += 1

      const shouldRecheckSsid = signatureChanged || ticksSinceSsidCheck >= SSID_RECHECK_TICKS
      if (!signatureChanged && !shouldRecheckSsid) return

      if (signatureChanged) {
        lastSignature = signature
        invalidateSsidCache()
      }
      if (shouldRecheckSsid) ticksSinceSsidCheck = 0

      const freshNet = await getNetworkDetails(shouldRecheckSsid)

      if (freshNet.ip !== currentNet.ip || freshNet.network !== currentNet.network) {
        console.info(
          `[Rede alterada] ${currentNet.ip} (${currentNet.network}) -> ${freshNet.ip} (${freshNet.network})`
        )
        currentNet = freshNet
        mdns.updateIp(currentNet.ip)
        emitNetwork()
      }
    } catch {
      // Detecção de rede é best-effort: nunca derruba o servidor.
    } finally {
      networkTickBusy = false
    }
  }, NETWORK_TICK_MS)

  // ── Atualização contínua de métricas ao vivo ──
  setInterval(() => {
    const state = roomSessionState.buildPublicState()
    if (state.isStreaming && state.connectedCount > 0) {
      io.emit('room:state_update', state)
    }
  }, 5000)

  activePort = await listenWithFallback(httpServer, HTTP_PORT_CANDIDATES)
  process.send?.({ type: 'server-ready', port: activePort })
  await mdns.start(currentNet.ip, activePort)
  emitNetwork()
}

startServer()
