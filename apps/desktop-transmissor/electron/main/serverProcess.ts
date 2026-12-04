import { app, dialog } from 'electron'
import { fork, type ChildProcess } from 'node:child_process'
import net from 'node:net'
import path from 'node:path'

type ServerProcessParams = {
  mainDist: string
  appRoot: string
  rendererDist: string
  signalingPort?: number
}

export type ServerProcessController = {
  start: () => Promise<number>
  stop: () => void
  isRunning: () => boolean
  getActiveSignalingPort: () => number
}

const isPortListening = (port: number): Promise<boolean> => {
  return new Promise((resolve) => {
    const socket = net.createConnection({ host: '127.0.0.1', port })
    socket.setTimeout(400)

    socket.once('connect', () => {
      socket.end()
      resolve(true)
    })

    socket.once('timeout', () => {
      socket.destroy()
      resolve(false)
    })

    socket.once('error', () => {
      resolve(false)
    })
  })
}

const canBindOnHost = (port: number, host: string): Promise<boolean> => {
  return new Promise((resolve) => {
    const server = net.createServer()
    server.unref()

    server.once('error', () => {
      resolve(false)
    })

    server.listen({ port, host, exclusive: true }, () => {
      server.close(() => resolve(true))
    })
  })
}

const isPortAvailable = async (port: number): Promise<boolean> => {
  const canBindLoopback = await canBindOnHost(port, '127.0.0.1')
  if (!canBindLoopback) return false

  const canBindAllInterfaces = await canBindOnHost(port, '0.0.0.0')
  if (!canBindAllInterfaces) return false

  return true
}

export const resolveAvailablePort = async (
  preferred = 3000,
  fallback = 8080,
): Promise<number> => {
  if (await isPortAvailable(preferred)) {
    return preferred
  }

  if (fallback !== preferred && (await isPortAvailable(fallback))) {
    return fallback
  }

  return new Promise((resolve) => {
    const server = net.createServer()
    server.unref()

    server.once('error', () => {
      resolve(fallback)
    })

    server.listen({ port: 0, host: '0.0.0.0', exclusive: true }, () => {
      const address = server.address()
      const resolvedPort = typeof address === 'object' && address ? address.port : fallback
      server.close(() => resolve(resolvedPort))
    })
  })
}

export const createServerProcessController = ({
  mainDist,
  appRoot,
  rendererDist,
  signalingPort = 3000,
}: ServerProcessParams): ServerProcessController => {
  let serverProcess: ChildProcess | null = null
  let startingPromise: Promise<number> | null = null
  let activePort = signalingPort
  let stopped = false

  process.env.SIGNALING_PORT = String(activePort)

  const stop = () => {
    stopped = true
    if (!serverProcess) return

    const child = serverProcess
    serverProcess = null
    child.removeAllListeners()
    child.kill('SIGTERM')

    // Os workers nativos do Mediasoup são netos deste processo e nem sempre
    // caem com o SIGTERM. Se sobrarem, a porta ativa continua ocupada e o app
    // só volta a funcionar depois de fechar e abrir de novo — daí o SIGKILL.
    const forceKill = setTimeout(() => {
      try {
        if (child.exitCode === null && child.signalCode === null) child.kill('SIGKILL')
      } catch {
        /* noop */
      }
    }, 1500)

    forceKill.unref?.()
  }

  const isRunning = () => serverProcess !== null

  const getActiveSignalingPort = () => activePort

  const start = async (): Promise<number> => {
    if (serverProcess) return activePort
    if (startingPromise) return startingPromise

    stopped = false

    startingPromise = (async () => {
      try {
        const resolvedPort = await resolveAvailablePort(signalingPort, 8080)
        activePort = resolvedPort
        process.env.SIGNALING_PORT = String(activePort)

        if (stopped) {
          return activePort
        }

        const serverPath = path.join(mainDist, 'server.js')
        const boundPort = activePort

        serverProcess = fork(serverPath, [], {
          env: {
            ...process.env,
            SIGNALING_PORT: String(boundPort),
            RENDERER_DIST: rendererDist,
            APP_ROOT: appRoot,
            IS_PACKAGED: app.isPackaged.toString(),
            RESOURCES_PATH: process.resourcesPath,
          },
          stdio: 'inherit',
        })

        serverProcess.on('error', () => {
          serverProcess = null
        })

        serverProcess.on('exit', (code) => {
          serverProcess = null
          if (code === 0 || code === null) return

          void (async () => {
            const signalingAlreadyRunning = await isPortListening(boundPort)
            if (signalingAlreadyRunning) return

            if (app.isPackaged) {
              dialog.showErrorBox(
                'Erro Crítico no Servidor',
                `O motor de vídeo (Mediasoup) falhou ao iniciar (Código: ${code}).\nIsso geralmente ocorre se o executável do worker ficou preso dentro do app.asar.`
              )
            }
          })()
        })

        return activePort
      } finally {
        startingPromise = null
      }
    })()

    return startingPromise
  }

  return {
    start,
    stop,
    isRunning,
    getActiveSignalingPort,
  }
}
