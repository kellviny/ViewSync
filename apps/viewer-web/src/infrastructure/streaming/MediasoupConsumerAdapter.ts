import { Device, type types } from 'mediasoup-client'
import type { SignalingPort } from '../../application/ports/SignalingPort'
import type { ConsumerPort } from '../../application/ports/ConsumerPort'

export const createMediasoupConsumerAdapter = (signaling: SignalingPort): ConsumerPort => {
  let device: Device | null = null
  let transport: types.Transport | null = null

  const consumeStream = async (producerId: string): Promise<MediaStream> => {
    // 1. Carrega o Device com as capacidades do router
    const rtpCapabilities = await signaling.getRouterRtpCapabilities()
    if (!device) {
      device = new Device()
      await device.load({ routerRtpCapabilities: rtpCapabilities as types.RtpCapabilities })
    }

    // 2. Cria o transport de recebimento
    const transportParams = await signaling.createWebRtcTransport('recv')
    const recvTransport = device.createRecvTransport(transportParams as types.TransportOptions)
    transport = recvTransport

    // 3. Handler de conexão DTLS
    recvTransport.on('connect', ({ dtlsParameters }, callback, errback) => {
      signaling
        .connectWebRtcTransport(recvTransport.id, dtlsParameters)
        .then(() => callback())
        .catch((err) => errback(err instanceof Error ? err : new Error(String(err))))
    })

    // 4. Consome o producer
    const consumerParams = await signaling.consumeStream({
      transportId: recvTransport.id,
      producerId,
      rtpCapabilities: device.rtpCapabilities,
    })

    const consumer = await recvTransport.consume(consumerParams as types.ConsumerOptions)

    // 5. Resume — o servidor cria o consumer pausado
    await signaling.resumeConsumer(recvTransport.id, consumer.id)

    return new MediaStream([consumer.track])
  }

  const dispose = () => {
    try { transport?.close() } catch {}
    transport = null
    device = null
  }

  return { consumeStream, dispose }
}
