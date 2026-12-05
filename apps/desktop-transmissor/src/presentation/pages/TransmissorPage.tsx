import { QrCode, Shield } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useTransmissorController } from '../hooks/useTransmissorController'
import { useCopyFeedback } from '../hooks/useCopyFeedback'
import { CopyableLinkRow } from '../components/CopyableLinkRow'
import { SourceSelectionGrid } from '../components/SourceSelectionGrid'
import { StreamSettingsBar } from '../components/StreamSettingsBar'
import { StreamingPanel } from '../components/StreamingPanel'
import { StudioHeader } from '../components/StudioHeader'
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

  const adminCopy = useCopyFeedback()
  const adminUrl = roomMode === 'institutional' && adminToken ? `${ipUrl}/admin#${adminToken}` : ''
  const qrValue = adminUrl || ipUrl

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
      />

      <main className="flex-1 overflow-y-auto p-5">
        <div className="max-w-6xl mx-auto space-y-5">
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
              selectedSource={selectedSource}
              serverIp={serverIp}
              serverPort={serverPort}
              sources={sources}
              videoRef={videoRef}
              onCopyUrl={copyUrl}
              onCopyIpUrl={copyIpUrl}
              onSelectSource={setSelectedSource}
              onPrivacyShield={setPrivacyShield}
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

              {/* Card único: Acesso da Sala / Painel do Professor */}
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
                    {roomMode === 'institutional' ? (
                      <Shield className="w-5 h-5" />
                    ) : (
                      <QrCode className="w-5 h-5" />
                    )}
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-base font-semibold text-[#e3e3e3]">
                      {roomMode === 'institutional' ? 'Painel do Professor' : 'Acesso da Sala'}
                    </h3>
                    <p className="text-xs" style={{ color: 'var(--vs-text-secondary)' }}>
                      {roomMode === 'institutional'
                        ? 'Escaneie para gerenciar a sala pelo celular'
                        : 'Escaneie ou envie o endereço aos alunos'}
                    </p>
                  </div>

                  <div className="p-3.5 bg-white rounded-2xl shadow-sm">
                    <QRCodeSVG value={qrValue} size={156} fgColor="#101012" bgColor="#ffffff" />
                  </div>

                  <div className="w-full space-y-2">
                    {adminUrl && (
                      <CopyableLinkRow
                        label="Link de administração"
                        value={adminUrl}
                        copied={adminCopy.copied}
                        onCopy={() => adminCopy.copy(adminUrl)}
                        variant="primary"
                      />
                    )}

                    <CopyableLinkRow
                      label={roomMode === 'institutional' ? 'Link da sala (.local)' : 'Endereço principal'}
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
