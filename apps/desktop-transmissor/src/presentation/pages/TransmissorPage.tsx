import { AlertCircle, Check, Copy, QrCode, Smartphone, X } from 'lucide-react'
import { useState } from 'react'
import { QRCodeSVG } from 'qrcode.react'
import { useTransmissorController } from '../hooks/useTransmissorController'
import { ReportModal } from '../components/ReportModal'
import { SourceSelectionGrid } from '../components/SourceSelectionGrid'
import { StreamSettingsBar } from '../components/StreamSettingsBar'
import { StreamingPanel } from '../components/StreamingPanel'
import { StudioHeader } from '../components/StudioHeader'

type PreStreamQrTab = 'ip' | 'mdns' | 'admin'

export const TransmissorPage = () => {
  const {
    appMode,
    setAppMode,
    copied,
    copiedTarget,
    copyUrl,
    statusAnnouncement,
    streamError,
    setStreamError,
    updateStatus,
    checkForUpdates,
    downloadUpdate,
    quitAndInstallUpdate,
    openExternalUrl,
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
    serverHostname,
    serverIp,
    serverPort,
    setFps,
    setPassword,
    setSelectedSource,
    sources,
    videoRef,
  } = useTransmissorController()

  const [qrTab, setQrTab] = useState<PreStreamQrTab>('ip')

  const effectiveHost = serverHostname || 'viewsync.local'
  const friendlyEndpoint = `${effectiveHost}:${serverPort}`
  const directIpEndpoint = `${serverIp}:${serverPort}`
  const adminUrl = adminToken ? `${ipUrl}/admin#${adminToken}` : `${ipUrl}/admin`

  const activeQrValue =
    qrTab === 'mdns' ? mdnsUrl : qrTab === 'admin' ? adminUrl : ipUrl

  const isMdnsCopied = copied && copiedTarget === 'mdns'
  const isIpCopied = copied && copiedTarget === 'ip'
  const isAdminCopied = copied && copiedTarget === 'admin'

  const qrTabs: { id: PreStreamQrTab; label: string }[] = [
    { id: 'ip', label: 'QR Aluno (IP)' },
    { id: 'mdns', label: 'QR Aluno (.local)' },
    { id: 'admin', label: 'QR Professor (/admin)' },
  ]

  return (
    <div
      data-mode={appMode}
      className="flex flex-col h-screen select-none bg-[var(--m3-surface)] text-[var(--m3-on-surface)]"
    >
      {/* Centralized polite screen-reader announcer for clipboard & updater feedback */}
      <p role="status" aria-live="polite" aria-atomic="true" className="sr-only">
        {statusAnnouncement}
      </p>

      <StudioHeader
        appMode={appMode}
        isConnected={isConnected}
        isStreaming={isStreaming}
        networkName={networkName}
        serverIp={serverIp}
        serverPort={serverPort}
        serverHostname={effectiveHost}
        mdnsUrl={mdnsUrl}
        ipUrl={ipUrl}
        mdnsActive={mdnsActive}
        copied={copied}
        copiedTarget={copiedTarget}
        updateStatus={updateStatus}
        onCopyUrl={copyUrl}
        onCheckForUpdates={checkForUpdates}
        onDownloadUpdate={downloadUpdate}
        onQuitAndInstallUpdate={quitAndInstallUpdate}
        onOpenExternalUrl={openExternalUrl}
        onStopStream={onStopStream}
      />

      <main className="flex-1 overflow-y-auto px-5 py-4">
        <div className="max-w-6xl mx-auto space-y-4">
          {streamError && (
            <div
              role="alert"
              className="rounded-2xl px-4 py-3 bg-[var(--m3-warning-container)]/75 border border-[var(--m3-warning)]/35 text-xs text-[var(--m3-warning)] flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5">
                <AlertCircle aria-hidden="true" className="w-4 h-4 shrink-0" />
                <span>{streamError}</span>
              </div>
              <button
                type="button"
                aria-label="Dispensar aviso"
                onClick={() => setStreamError(null)}
                className="w-7 h-7 rounded-full flex items-center justify-center hover:bg-black/20 cursor-pointer"
              >
                <X aria-hidden="true" className="w-3.5 h-3.5" />
              </button>
            </div>
          )}

          <StreamSettingsBar
            appMode={appMode}
            fps={fps}
            password={password}
            isStreaming={isStreaming}
            isStarting={isStarting}
            canStart={Boolean(selectedSource)}
            networkInterfaces={networkInterfaces}
            serverIp={serverIp}
            onChangeAppMode={setAppMode}
            onChangeFps={setFps}
            onChangePassword={setPassword}
            onSetNetwork={onSetNetwork}
            onStartStream={onStartStream}
          />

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
              serverHostname={effectiveHost}
              serverIp={serverIp}
              serverPort={serverPort}
              sources={sources}
              videoRef={videoRef}
              onCopyUrl={copyUrl}
              onSelectSource={setSelectedSource}
              onPrivacyShield={setPrivacyShield}
            />
          ) : (
            <div className="flex flex-col lg:flex-row gap-6 items-start">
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

              {/* Right-hand Acesso à Sala Material 3 Card */}
              <aside
                aria-labelledby="room-access-heading"
                className="w-full lg:w-[320px] shrink-0 rounded-3xl bg-[var(--m3-surface-container)] border border-[var(--m3-outline-variant)]/50 p-6 space-y-4"
              >
                <div className="flex items-start gap-3">
                  <div
                    aria-hidden="true"
                    className="w-9 h-9 rounded-2xl bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0"
                  >
                    {qrTab === 'admin' ? (
                      <Smartphone className="w-4 h-4" />
                    ) : (
                      <QrCode className="w-4 h-4" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <h2
                      id="room-access-heading"
                      className="text-sm font-semibold text-[var(--m3-on-surface)]"
                    >
                      Acesso à Sala
                    </h2>
                    <p className="text-xs text-[var(--m3-on-surface-variant)]">
                      Compartilhe com a turma ou abra o controle mobile
                    </p>
                  </div>
                </div>

                {/* QR Mode Toggle Tabs */}
                <div
                  role="toolbar"
                  aria-label="Selecionar destino do QR Code"
                  className="grid grid-cols-3 gap-1 p-1 rounded-2xl bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]/45"
                >
                  {qrTabs.map((tab) => {
                    const active = qrTab === tab.id
                    return (
                      <button
                        key={tab.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setQrTab(tab.id)}
                        className={`m3-interactive py-1.5 px-1.5 rounded-xl text-[10px] leading-tight font-medium text-center cursor-pointer ${
                          active
                            ? 'bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] font-semibold'
                            : 'text-[var(--m3-on-surface-variant)] hover:text-[var(--m3-on-surface)]'
                        }`}
                      >
                        {tab.label}
                      </button>
                    )
                  })}
                </div>

                {/* Crisp QR Preview */}
                <div className="flex flex-col items-center gap-2.5">
                  <div className="p-3.5 bg-white rounded-2xl shadow-sm">
                    <QRCodeSVG value={activeQrValue} size={160} />
                  </div>
                  <p className="text-[11px] text-center text-[var(--m3-on-surface-variant)]">
                    {qrTab === 'admin'
                      ? 'Uso exclusivo do professor para monitorar alunos pelo celular'
                      : qrTab === 'mdns'
                        ? 'Ideal para iOS, macOS e notebooks na mesma rede Wi-Fi'
                        : 'Compatível com todos os celulares Android, iOS e computadores'}
                  </p>
                </div>

                {qrTab === 'admin' && (
                  <button
                    type="button"
                    onClick={() => copyUrl(adminUrl, 'admin')}
                    className="m3-btn-tonal w-full h-9 px-3.5 text-xs font-semibold"
                  >
                    {isAdminCopied ? (
                      <>
                        <Check aria-hidden="true" className="w-3.5 h-3.5 text-[var(--m3-live)]" />
                        Link /admin copiado
                      </>
                    ) : (
                      <>
                        <Copy aria-hidden="true" className="w-3.5 h-3.5" />
                        Copiar link do professor (/admin)
                      </>
                    )}
                  </button>
                )}

                {/* Dual Copyable Endpoints */}
                <div className="pt-3 border-t border-[var(--m3-outline-variant)]/45 space-y-2.5">
                  <span className="block text-[11px] font-medium text-[var(--m3-on-surface-variant)]">
                    Endereços para os alunos
                  </span>

                  {/* 1. Domínio amigável (mDNS) */}
                  <div
                    className={`rounded-2xl px-3.5 py-2.5 bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]/55 flex items-center justify-between gap-2 ${
                      mdnsActive ? '' : 'opacity-70'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[11px] text-[var(--m3-on-surface-variant)]">
                          Domínio amigável
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-semibold bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)]">
                          mDNS
                        </span>
                      </div>
                      <span className="block text-xs font-mono font-semibold text-[var(--m3-primary)] truncate">
                        {friendlyEndpoint}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyUrl(mdnsUrl, 'mdns')}
                      aria-label={`Copiar domínio amigável ${friendlyEndpoint}`}
                      className="m3-interactive w-8 h-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-highest)] hover:text-[var(--m3-on-surface)] shrink-0 cursor-pointer"
                    >
                      {isMdnsCopied ? (
                        <Check aria-hidden="true" className="w-4 h-4 text-[var(--m3-live)]" />
                      ) : (
                        <Copy aria-hidden="true" className="w-4 h-4" />
                      )}
                    </button>
                  </div>

                  {/* 2. IP Direto (Universal) */}
                  <div className="rounded-2xl px-3.5 py-2.5 bg-[var(--m3-surface-container-low)] border border-[var(--m3-outline-variant)]/55 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 mb-0.5">
                        <span className="text-[11px] text-[var(--m3-on-surface-variant)]">
                          IP Direto
                        </span>
                        <span className="px-1.5 py-0.2 rounded-full text-[10px] font-medium bg-[var(--m3-surface-container-highest)] text-[var(--m3-on-surface-variant)]">
                          Universal
                        </span>
                      </div>
                      <span className="block text-xs font-mono font-semibold text-[var(--m3-on-surface)] truncate">
                        {directIpEndpoint}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyUrl(ipUrl, 'ip')}
                      aria-label={`Copiar IP direto ${directIpEndpoint}`}
                      className="m3-interactive w-8 h-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-highest)] hover:text-[var(--m3-on-surface)] shrink-0 cursor-pointer"
                    >
                      {isIpCopied ? (
                        <Check aria-hidden="true" className="w-4 h-4 text-[var(--m3-live)]" />
                      ) : (
                        <Copy aria-hidden="true" className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                </div>
              </aside>
            </div>
          )}
        </div>
      </main>

      <ReportModal report={streamReport} onClose={() => setStreamReport(null)} />

      <footer className="px-5 py-2 text-center text-[11px] text-[var(--m3-on-surface-variant)] border-t border-[var(--m3-outline-variant)]/35 bg-[var(--m3-surface)] shrink-0">
        ViewSync • Transmissão Acadêmica 100% Local (Offline LAN)
      </footer>
    </div>
  )
}
