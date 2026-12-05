import { useEffect, useState } from 'react'
import { ArrowLeft, QrCode, Shield } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useTransmissorController } from '../hooks/useTransmissorController'
import { useCopyFeedback } from '../hooks/useCopyFeedback'
import { CopyableLinkRow } from '../components/CopyableLinkRow'
import { SourceSelectionGrid } from '../components/SourceSelectionGrid'
import { StreamSettingsBar } from '../components/StreamSettingsBar'
import { StreamingPanel } from '../components/StreamingPanel'
import { StudioHeader } from '../components/StudioHeader'
import { LessonHistoryModal } from '../components/LessonHistoryModal'
import { ReportModal } from '../components/ReportModal'
import { UpdateNotification } from '../components/UpdateNotification'

export const TransmissorPage = () => {
  const {
    copied,
    copiedIp,
    copyUrl,
    copyIpUrl,
    fps,
    ipUrl,
    isConnected,
    isStarting,
    isStreaming,
    mdnsUrl,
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
    roomMode,
    roomState,
    messages,
    pinnedMessage,
    chatMode,
    chatPaused,
    files,
    filesEnabled,
    handQueue,
    sendChatMessage,
    pinChatMessage,
    clearChat,
    setChatMode,
    setChatPaused,
    lowerHand,
    lowerAllHands,
    pickAndAddFiles,
    removeFile,
    setFilesEnabled,
    setRoomLocked,
    kickViewer,
    screenAccess,
    requestScreenAccess,
    restartApp,
    selectedSource,
    serverIp,
    serverPort,
    setFps,
    setPassword,
    setRoomMode,
    setSelectedSource,
    sources,
    videoRef,
  } = useTransmissorController()

  const [showAdminQr, setShowAdminQr] = useState(false)
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
  const adminCopy = useCopyFeedback()
  const adminUrl = roomMode === 'institutional' && adminToken ? `${ipUrl}/admin#${adminToken}` : ''
  const isAdminQrVisible = roomMode === 'institutional' && showAdminQr

  useEffect(() => {
    setShowAdminQr(false)
  }, [roomMode, isStreaming])

  return (
    <div
      className="flex flex-col h-screen select-none"
      style={{
        background: 'var(--vs-surface-dim)',
        color: 'var(--vs-text-primary)',
      }}
    >
      <StudioHeader
        isConnected={isConnected}
        isStreaming={isStreaming}
        networkName={networkName}
        onStopStream={onStopStream}
        onOpenHistory={() => setIsHistoryModalOpen(true)}
      />

      <main className="flex-1 overflow-y-auto p-5">
        <div className="max-w-7xl mx-auto space-y-5">
          {/* Barra de configurações — oculta automaticamente quando isStreaming */}
          <StreamSettingsBar
            fps={fps}
            roomMode={roomMode}
            password={password}
            isStreaming={isStreaming}
            isStarting={isStarting}
            canStart={!!selectedSource}
            networkInterfaces={networkInterfaces}
            serverIp={serverIp}
            onChangeFps={setFps}
            onChangeRoomMode={setRoomMode}
            onChangePassword={setPassword}
            onSetNetwork={onSetNetwork}
            onStartStream={onStartStream}
          />

          {isStreaming ? (
            <StreamingPanel
              copied={copied}
              copiedIp={copiedIp}
              fps={fps}
              roomMode={roomMode}
              mdnsUrl={mdnsUrl}
              ipUrl={ipUrl}
              networkName={networkName}
              password={password}
              adminToken={adminToken}
              roomState={roomState}
              messages={messages}
              pinnedMessage={pinnedMessage}
              chatMode={chatMode}
              chatPaused={chatPaused}
              files={files}
              filesEnabled={filesEnabled}
              handQueue={handQueue}
              selectedSource={selectedSource}
              serverIp={serverIp}
              serverPort={serverPort}
              sources={sources}
              videoRef={videoRef}
              onCopyUrl={copyUrl}
              onCopyIpUrl={copyIpUrl}
              onSelectSource={setSelectedSource}
              onPrivacyShield={setPrivacyShield}
              onSendMessage={sendChatMessage}
              onPinMessage={pinChatMessage}
              onClearChat={clearChat}
              onSetChatMode={setChatMode}
              onSetChatPaused={setChatPaused}
              onLowerHand={lowerHand}
              onLowerAllHands={lowerAllHands}
              onPickAndAddFiles={pickAndAddFiles}
              onRemoveFile={removeFile}
              onSetFilesEnabled={setFilesEnabled}
              onSetRoomLocked={setRoomLocked}
              onKickViewer={kickViewer}
            />
          ) : (
            <div className="flex flex-col lg:flex-row gap-5 items-start">
              <div className="flex-1 min-w-0 w-full">
                <SourceSelectionGrid
                  sources={sources}
                  selectedSource={selectedSource}
                  onSelectSource={setSelectedSource}
                  screenAccess={screenAccess}
                  onRequestScreenAccess={requestScreenAccess}
                  onRestartApp={restartApp}
                />
              </div>

              {/* Card lateral: Acesso dos Alunos por padrão; Painel Admin sob demanda */}
              <aside className="w-full lg:w-[310px] shrink-0 animate-fade-up">
                <div className="glass-panel rounded-3xl p-5 flex flex-col items-center text-center gap-4 border border-white/10">
                  <div
                    className="w-10 h-10 rounded-2xl flex items-center justify-center"
                    style={{
                      background: 'rgba(168, 199, 250, 0.14)',
                      border: '1px solid rgba(168, 199, 250, 0.25)',
                      color: 'var(--vs-primary)',
                    }}
                  >
                    {isAdminQrVisible ? (
                      <Shield className="w-5 h-5" />
                    ) : (
                      <QrCode className="w-5 h-5" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[#e3e3e3]">
                      {isAdminQrVisible ? 'Painel Admin' : 'Acesso dos Alunos'}
                    </h3>
                    <p className="text-xs" style={{ color: 'var(--vs-text-secondary)' }}>
                      {isAdminQrVisible
                        ? 'Escaneie para gerenciar a sala pelo celular'
                        : 'Escaneie ou envie o endereço aos alunos'}
                    </p>
                  </div>

                  {isAdminQrVisible ? (
                    <>
                      <div
                        className="px-3 py-1 rounded-full text-[11px] font-medium"
                        style={{
                          background: 'rgba(249, 171, 0, 0.12)',
                          border: '1px solid rgba(249, 171, 0, 0.28)',
                          color: 'var(--vs-hand)',
                        }}
                      >
                        Token privado — evite exibir no projetor
                      </div>

                      {adminUrl ? (
                        <>
                          <div className="p-3.5 bg-white rounded-2xl shadow-sm">
                            <QRCodeSVG
                              value={adminUrl}
                              size={156}
                              fgColor="#101012"
                              bgColor="#ffffff"
                            />
                          </div>

                          <div className="w-full">
                            <CopyableLinkRow
                              label="Link de administração"
                              value={adminUrl}
                              copied={adminCopy.copied}
                              onCopy={() => adminCopy.copy(adminUrl)}
                              variant="primary"
                            />
                          </div>
                        </>
                      ) : (
                        <p
                          className="text-xs py-6 text-center"
                          style={{ color: 'var(--vs-text-secondary)' }}
                        >
                          Token de administração ainda não disponível.
                        </p>
                      )}

                      <button
                        type="button"
                        onClick={() => setShowAdminQr(false)}
                        className="w-full py-2 px-3 rounded-full text-xs font-semibold flex items-center justify-center gap-1.5 transition-m3 cursor-pointer hover:brightness-110 active:scale-[0.98]"
                        style={{
                          background: 'rgba(168, 199, 250, 0.14)',
                          border: '1px solid rgba(168, 199, 250, 0.25)',
                          color: 'var(--vs-primary)',
                        }}
                      >
                        <ArrowLeft className="w-3.5 h-3.5" />
                        <span>Voltar para Acesso dos Alunos</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <div className="p-3.5 bg-white rounded-2xl shadow-sm">
                        <QRCodeSVG
                          value={ipUrl}
                          size={156}
                          fgColor="#101012"
                          bgColor="#ffffff"
                        />
                      </div>

                      <div className="w-full space-y-2">
                        <CopyableLinkRow
                          label="Endereço principal (.local)"
                          value={mdnsUrl}
                          copied={copied}
                          onCopy={copyUrl}
                          variant="primary"
                        />

                        <CopyableLinkRow
                          label="IP alternativo"
                          value={ipUrl}
                          copied={copiedIp}
                          onCopy={copyIpUrl}
                          variant="subtle"
                        />
                      </div>

                      {roomMode === 'institutional' && (
                        <button
                          type="button"
                          onClick={() => setShowAdminQr(true)}
                          title="Revelar QR Code e link privado do Painel Admin"
                          className="w-full py-2 px-3 rounded-full text-xs font-medium flex items-center justify-center gap-1.5 transition-m3 cursor-pointer hover:bg-white/10 active:scale-[0.98]"
                          style={{
                            background: 'rgba(255, 255, 255, 0.04)',
                            border: '1px solid rgba(255, 255, 255, 0.08)',
                            color: 'var(--vs-text-secondary)',
                          }}
                        >
                          <Shield className="w-3.5 h-3.5" style={{ color: 'var(--vs-primary)' }} />
                          <span>Painel Admin</span>
                        </button>
                      )}
                    </>
                  )}
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>

      {streamReport && (
        <ReportModal
          report={streamReport}
          onClose={() => setStreamReport(null)}
        />
      )}

      {isHistoryModalOpen && (
        <LessonHistoryModal onClose={() => setIsHistoryModalOpen(false)} />
      )}

      <UpdateNotification />

      <footer
        className="px-6 py-2 text-center text-[11px] font-medium shrink-0"
        style={{
          color: 'var(--vs-text-secondary)',
          opacity: 0.65,
          borderTop: '1px solid rgba(255, 255, 255, 0.06)',
          background: 'var(--vs-surface-dim)',
          fontFamily: 'var(--font-mono)',
        }}
      >
        © 2026 ViewSync • by Kellviny
      </footer>
    </div>
  )
}
