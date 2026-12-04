import { useTransmissorController } from '../hooks/useTransmissorController'
import { SourceSelectionGrid } from '../components/SourceSelectionGrid'
import { StreamSettingsBar } from '../components/StreamSettingsBar'
import { StreamingPanel } from '../components/StreamingPanel'
import { StudioHeader } from '../components/StudioHeader'
import { ReportModal } from '../components/ReportModal'
import { Check, Copy, Shield } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'

export const TransmissorPage = () => {
  const {
    appMode,
    setAppMode,
    copied,
    copiedTarget,
    copyUrl,
    fps,
    ipUrl,
    mdnsUrl,
    mdnsActive,
    isConnected,
    isStarting,
    isStreaming,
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
    roomState,
    screenAccess,
    requestScreenAccess,
    restartApp,
    selectedSource,
    serverIp,
    serverPort,
    setFps,
    setPassword,
    setSelectedSource,
    sources,
    videoRef,
  } = useTransmissorController()

  const isInstitutional = appMode === 'institutional'
  const adminUrl = adminToken ? `${ipUrl}/admin#${adminToken}` : ipUrl
  const qrValue = isInstitutional && adminToken ? adminUrl : ipUrl
  const isMdnsCopied = copied && copiedTarget === 'mdns'
  const isIpCopied = copied && copiedTarget === 'ip'
  const isAdminCopied = copied && copiedTarget === 'admin'

  return (
    <div
      className="flex flex-col h-screen select-none"
      style={{ background: 'var(--vs-bg-base)', color: 'var(--vs-text)' }}
    >
      {/* Header — always visible; shows dual URLs and stop button when streaming */}
      <StudioHeader
        isConnected={isConnected}
        isStreaming={isStreaming}
        networkName={networkName}
        serverIp={serverIp}
        serverPort={serverPort}
        mdnsUrl={mdnsUrl}
        ipUrl={ipUrl}
        mdnsActive={mdnsActive}
        onStopStream={onStopStream}
      />

      <main className="flex-1 overflow-y-auto p-4">
        <div className="max-w-5xl mx-auto space-y-4">

          {/* Settings bar — hides itself when isStreaming */}
          <StreamSettingsBar
            appMode={appMode}
            fps={fps}
            password={password}
            isStreaming={isStreaming}
            isStarting={isStarting}
            canStart={!!selectedSource}
            networkInterfaces={networkInterfaces}
            serverIp={serverIp}
            onChangeAppMode={setAppMode}
            onChangeFps={setFps}
            onChangePassword={setPassword}
            onSetNetwork={onSetNetwork}
            onStartStream={onStartStream}
          />

          {/* Main content */}
          {isStreaming ? (
            <StreamingPanel
              appMode={appMode}
              copied={copied}
              copiedTarget={copiedTarget}
              fps={fps}
              ipUrl={ipUrl}
              mdnsUrl={mdnsUrl}
              mdnsActive={mdnsActive}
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
              onSelectSource={setSelectedSource}
              onPrivacyShield={setPrivacyShield}
            />
          ) : (
            <div className="flex gap-6 items-start">
              <div className="flex-1">
                <SourceSelectionGrid
                  sources={sources}
                  selectedSource={selectedSource}
                  onSelectSource={setSelectedSource}
                  screenAccess={screenAccess}
                  onRequestScreenAccess={requestScreenAccess}
                  onRestartApp={restartApp}
                />
              </div>

              {/* QR Code + Dual LAN URLs sidebar shown before starting */}
              <div className="w-[290px] animate-fade-up shrink-0">
                <div
                  className="rounded-2xl p-5 flex flex-col items-center text-center gap-3.5"
                  style={{ background: 'var(--vs-bg-card)', border: '1px solid var(--vs-border)' }}
                >
                  <div className="w-10 h-10 rounded-full flex items-center justify-center bg-indigo-500/20 border border-indigo-500/30">
                    <Shield className="w-5 h-5 text-indigo-400" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-white mb-1">
                      {isInstitutional ? 'Painel do Professor' : 'Acesso da Sala'}
                    </h3>
                    <p className="text-[10px] text-gray-400">
                      {isInstitutional
                        ? 'Gerencie a sala pelo celular ou compartilhe os links abaixo'
                        : 'Escaneie o QR Code ou use um dos links abaixo'}
                    </p>
                  </div>
                  <div className="p-3 bg-white rounded-xl">
                    <QRCodeSVG value={qrValue} size={152} />
                  </div>

                  {isInstitutional && adminToken && (
                    <button
                      type="button"
                      onClick={() => copyUrl(adminUrl, 'admin')}
                      className="w-full py-1.5 px-3 rounded-lg text-[10px] font-bold uppercase tracking-widest bg-indigo-500/15 border border-indigo-500/30 text-indigo-300 hover:text-white transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                    >
                      {isAdminCopied ? <Check className="w-3 h-3" /> : <Copy className="w-3 h-3" />}
                      {isAdminCopied ? 'Link Admin Copiado!' : 'Copiar Link Admin'}
                    </button>
                  )}

                  {/* Dual Student Access URLs (mDNS + Numeric IP) */}
                  <div className="w-full pt-2 space-y-2 text-left" style={{ borderTop: '1px solid var(--vs-border)' }}>
                    <span className="block text-[9px] font-black uppercase tracking-widest text-center" style={{ color: 'var(--vs-text-muted)' }}>
                      Links dos Alunos
                    </span>

                    <div
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl"
                      style={{
                        background: 'rgba(99,102,241,0.08)',
                        border: '1px solid var(--vs-border-accent)',
                        opacity: mdnsActive ? 1 : 0.65,
                      }}
                    >
                      <div className="min-w-0">
                        <span className="block text-[8px] font-bold uppercase tracking-wider" style={{ color: 'var(--vs-text-muted)' }}>
                          Endereço Rápido (mDNS)
                        </span>
                        <span className="block text-[11px] font-mono font-black truncate" style={{ color: 'var(--vs-neon)' }}>
                          {mdnsUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyUrl(mdnsUrl, 'mdns')}
                        title="Copiar endereço viewsync.local"
                        className="p-1.5 rounded-lg cursor-pointer transition-colors hover:bg-white/10 shrink-0"
                        style={{ color: isMdnsCopied ? 'var(--vs-neon)' : 'var(--vs-text-muted)' }}
                      >
                        {isMdnsCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>

                    <div
                      className="flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl"
                      style={{
                        background: 'rgba(255,255,255,0.03)',
                        border: '1px solid var(--vs-border)',
                      }}
                    >
                      <div className="min-w-0">
                        <span className="block text-[8px] font-bold uppercase tracking-wider" style={{ color: 'var(--vs-text-muted)' }}>
                          IP Direto (Fallback)
                        </span>
                        <span className="block text-[11px] font-mono font-bold text-gray-300 truncate">
                          {ipUrl}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => copyUrl(ipUrl, 'ip')}
                        title="Copiar IP numérico"
                        className="p-1.5 rounded-lg cursor-pointer transition-colors hover:bg-white/10 shrink-0"
                        style={{ color: isIpCopied ? 'var(--vs-neon)' : 'var(--vs-text-muted)' }}
                      >
                        {isIpCopied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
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

      <footer
        className="px-5 py-2 text-center text-[9px] font-bold uppercase tracking-[0.3em]"
        style={{
          color: 'var(--vs-text-dim)',
          borderTop: '1px solid var(--vs-border)',
          background: 'rgba(0,0,0,0.2)',
          fontFamily: 'var(--font-mono)',
        }}
      >
        © 2026 ViewSync &bull; by Kellviny
      </footer>
    </div>
  )
}
