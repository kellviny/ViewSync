import { useCallback, useEffect, useState } from 'react'
import { Check, Copy, Globe, QrCode, Shield, ShieldCheck, X } from 'lucide-react'
import { QRCodeSVG } from 'qrcode.react'
import { useTransmissorController } from '../hooks/useTransmissorController'
import { useCopyFeedback } from '../hooks/useCopyFeedback'
import { CopyableLinkRow } from '../components/CopyableLinkRow'
import { HostInteractionPanel } from '../components/HostInteractionPanel'
import { LessonHistoryModal } from '../components/LessonHistoryModal'
import { ReportModal } from '../components/ReportModal'
import { SettingsModal } from '../components/SettingsModal'
import {
  AudienceModal,
  LiveMetricsSummary,
  StreamingPanel,
} from '../components/StreamingPanel'
import { StudioHeader } from '../components/StudioHeader'
import { UpdateNotification } from '../components/UpdateNotification'

export const TransmissorPage = () => {
  const {
    copied,
    copiedIp,
    copyUrl,
    copyIpUrl,
    fps,
    hideWindowOnFullscreen,
    setHideWindowOnFullscreen,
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
    stagedFiles,
    uploads,
    studentUploadsEnabled,
    maxUploadSizeMb,
    handQueue,
    sendChatMessage,
    pinChatMessage,
    clearChat,
    setChatMode,
    setChatPaused,
    lowerHand,
    lowerAllHands,
    pickFilesToStage,
    toggleStagedFile,
    toggleAllStagedFiles,
    removeStagedFile,
    clearStagedFiles,
    sendSelectedStagedFiles,
    removeFile,
    setFilesEnabled,
    setStudentUploadsEnabled,
    setMaxUploadSizeMb,
    openUploadsFolder,
    setRoomLocked,
    kickViewer,
    screenAccess,
    requestScreenAccess,
    refreshSources,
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

  const [isSettingsModalOpen, setIsSettingsModalOpen] = useState(false)
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false)
  const [isAudienceModalOpen, setIsAudienceModalOpen] = useState(false)
  const [isStudentQrModalOpen, setIsStudentQrModalOpen] = useState(false)
  const [isAdminQrModalOpen, setIsAdminQrModalOpen] = useState(false)
  const adminCopy = useCopyFeedback()

  const effectiveIpUrl = ipUrl || `http://${serverIp}:${serverPort}`
  const effectiveMdnsUrl = mdnsUrl || `http://viewsync.local:${serverPort}`
  const mdnsHost = effectiveMdnsUrl.replace(/^https?:\/\//, '')
  const adminUrl = adminToken ? `${effectiveIpUrl}/admin#${adminToken}` : ''

  const handleSetAdminQrModalOpen = useCallback(
    (open: boolean) => {
      // Escudo de Privacidade: oculta o token da janela e pausa o vídeo enviado aos participantes enquanto visível.
      void setPrivacyShield(open)
      setIsAdminQrModalOpen(open)
    },
    [setPrivacyShield]
  )

  useEffect(() => {
    if (isAdminQrModalOpen) {
      handleSetAdminQrModalOpen(false)
    }
  }, [roomMode, isStreaming])

  useEffect(() => {
    if (!isStudentQrModalOpen && !isAdminQrModalOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      if (isAdminQrModalOpen) handleSetAdminQrModalOpen(false)
      if (isStudentQrModalOpen) setIsStudentQrModalOpen(false)
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [isStudentQrModalOpen, isAdminQrModalOpen, handleSetAdminQrModalOpen])

  return (
    <div className="flex flex-col h-screen select-none bg-m3-bg text-m3-on-surface transition-m3">
      <StudioHeader
        isConnected={isConnected}
        isStreaming={isStreaming}
        networkName={networkName}
        onStopStream={onStopStream}
        onOpenHistory={() => setIsHistoryModalOpen(true)}
        onOpenSettings={() => setIsSettingsModalOpen(true)}
      />

      <main className="flex-1 overflow-y-auto px-5 py-4">
        <div className="max-w-7xl mx-auto space-y-4">
          {/* Faixa horizontal única de acesso (estilo LanView) */}
          <section
            aria-label="Endereços de acesso da sala"
            className="bg-m3-surface border border-m3-outline-variant/45 rounded-2xl px-4 py-3 flex flex-wrap items-center justify-between gap-3 transition-m3"
          >
            <div className="flex flex-wrap items-center gap-2.5 min-w-0">
              <div className="flex items-center gap-2 text-xs font-semibold text-m3-on-surface shrink-0">
                <Globe className="w-4 h-4 text-m3-primary" />
                <span>Acesso da Sala:</span>
              </div>

              {/* Principal (.local) */}
              <div className="flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-m3-container border border-m3-outline-variant/45 text-xs">
                <span className="text-[10px] text-m3-primary font-bold uppercase tracking-wider hidden sm:inline">
                  Principal:
                </span>
                <span className="font-mono font-semibold text-m3-primary text-xs truncate max-w-[220px]">
                  {mdnsHost}
                </span>
                <button
                  type="button"
                  onClick={copyUrl}
                  title={`Copiar ${effectiveMdnsUrl}`}
                  className="px-2.5 py-1 rounded-full bg-m3-secondary-container text-m3-on-secondary-container text-[11px] font-semibold flex items-center gap-1 m3-state-layer m3-shape-morph cursor-pointer ml-1 shrink-0"
                >
                  {copied ? (
                    <>
                      <Check className="w-3 h-3 text-m3-tertiary" />
                      <span className="text-m3-tertiary">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>

              {/* Fallback IP */}
              <div className="flex items-center gap-1.5 pl-3 pr-1.5 py-1 rounded-full bg-m3-container border border-m3-outline-variant/45 text-xs">
                <span className="text-[10px] text-m3-on-surface-variant font-medium hidden md:inline">
                  Fallback IP:
                </span>
                <span className="font-mono text-m3-on-surface text-xs font-semibold truncate max-w-[210px]">
                  {effectiveIpUrl}
                </span>
                <button
                  type="button"
                  onClick={copyIpUrl}
                  title={`Copiar endereço alternativo ${effectiveIpUrl}`}
                  className="px-2.5 py-1 rounded-full bg-m3-container-high hover:bg-m3-container-highest text-m3-on-surface text-[11px] font-medium flex items-center gap-1 m3-state-layer m3-shape-morph cursor-pointer ml-1 shrink-0"
                >
                  {copiedIp ? (
                    <>
                      <Check className="w-3 h-3 text-m3-tertiary" />
                      <span className="text-m3-tertiary">Copiado</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3 h-3" />
                      <span>Copiar</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsStudentQrModalOpen(true)}
                title="Exibir QR Code para acesso dos participantes"
                className="px-3.5 py-1.5 rounded-full bg-m3-secondary-container text-m3-on-secondary-container text-xs font-semibold flex items-center gap-1.5 m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
              >
                <QrCode className="w-3.5 h-3.5" />
                <span>QR Participante</span>
              </button>

              <button
                type="button"
                onClick={() => handleSetAdminQrModalOpen(true)}
                title="Revelar QR Code e link protegido do Painel Admin"
                className="px-3.5 py-1.5 rounded-full bg-m3-container-high hover:bg-m3-container-highest border border-m3-outline-variant/50 text-m3-on-surface text-xs font-semibold flex items-center gap-1.5 m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
              >
                <Shield className="w-3.5 h-3.5 text-m3-primary" />
                <span>QR Admin</span>
              </button>
            </div>
          </section>

          {/* Layout unificado em 12 colunas (7 esquerda + 5 direita) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            <div className="lg:col-span-7 min-w-0">
              <StreamingPanel
                isStreaming={isStreaming}
                isStarting={isStarting}
                fps={fps}
                roomMode={roomMode}
                password={password}
                roomLocked={Boolean(roomState.roomLocked)}
                hideWindowOnFullscreen={hideWindowOnFullscreen}
                sources={sources}
                selectedSource={selectedSource}
                screenAccess={screenAccess}
                videoRef={videoRef}
                onSelectSource={setSelectedSource}
                onRefreshSources={() => void refreshSources()}
                onRequestScreenAccess={(openSettings) => void requestScreenAccess(openSettings)}
                onRestartApp={restartApp}
                onStartStream={() => void onStartStream()}
                onStopStream={onStopStream}
              />
            </div>

            <div className="lg:col-span-5 min-w-0 space-y-4">
              <LiveMetricsSummary
                roomState={roomState}
                onOpenAudienceModal={() => setIsAudienceModalOpen(true)}
                onSetRoomLocked={setRoomLocked}
              />

              <HostInteractionPanel
                viewers={roomState.viewers}
                handQueue={handQueue}
                messages={messages}
                pinnedMessage={pinnedMessage}
                chatMode={chatMode}
                chatPaused={chatPaused}
                files={files}
                filesEnabled={filesEnabled}
                stagedFiles={stagedFiles}
                uploads={uploads}
                studentUploadsEnabled={studentUploadsEnabled}
                maxUploadSizeMb={maxUploadSizeMb}
                onSendMessage={sendChatMessage}
                onPinMessage={pinChatMessage}
                onClearChat={clearChat}
                onSetChatMode={setChatMode}
                onSetChatPaused={setChatPaused}
                onLowerHand={lowerHand}
                onLowerAllHands={lowerAllHands}
                onPickFilesToStage={() => void pickFilesToStage()}
                onToggleStagedFile={toggleStagedFile}
                onToggleAllStagedFiles={toggleAllStagedFiles}
                onRemoveStagedFile={removeStagedFile}
                onClearStagedFiles={clearStagedFiles}
                onSendSelectedStagedFiles={sendSelectedStagedFiles}
                onRemoveFile={removeFile}
                onSetFilesEnabled={setFilesEnabled}
                onSetStudentUploadsEnabled={setStudentUploadsEnabled}
                onOpenUploadsFolder={() => void openUploadsFolder()}
              />
            </div>
          </div>
        </div>
      </main>

      {/* Modal QR Participante */}
      {isStudentQrModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="QR Code de Acesso do Participante"
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
        >
          <div className="bg-m3-surface rounded-3xl p-6 border border-m3-outline-variant/50 shadow-2xl flex flex-col items-center gap-4 max-w-sm w-full relative animate-scale-in">
            <button
              type="button"
              onClick={() => setIsStudentQrModalOpen(false)}
              aria-label="Fechar QR do Participante"
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant hover:text-m3-on-surface transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1 pt-1">
              <div className="flex items-center justify-center gap-2">
                <QrCode className="w-5 h-5 text-m3-primary" />
                <h2 className="text-base font-bold text-m3-on-surface">QR do Participante</h2>
              </div>
              <p className="text-xs text-m3-on-surface-variant">
                Os participantes podem escanear para entrar rapidamente na sessão
              </p>
            </div>

            <div className="p-3.5 bg-white rounded-2xl shadow-sm border border-m3-outline-variant/30">
              <QRCodeSVG value={effectiveIpUrl} size={204} fgColor="#101012" bgColor="#ffffff" />
            </div>

            <div className="w-full space-y-2">
              <CopyableLinkRow
                label="Endereço principal (.local)"
                value={effectiveMdnsUrl}
                copied={copied}
                onCopy={copyUrl}
                variant="primary"
              />

              <CopyableLinkRow
                label="Fallback IP (alternativo)"
                value={effectiveIpUrl}
                copied={copiedIp}
                onCopy={copyIpUrl}
                variant="subtle"
              />
            </div>

            <button
              type="button"
              onClick={() => setIsStudentQrModalOpen(false)}
              className="w-full py-2.5 rounded-full bg-m3-container-high hover:bg-m3-container-highest border border-m3-outline-variant/50 text-m3-on-surface font-medium text-xs m3-state-layer m3-shape-morph cursor-pointer"
            >
              Fechar
            </button>
          </div>
        </div>
      )}

      {/* Modal QR Admin (disponível nos 2 modos com Escudo de Privacidade) */}
      {isAdminQrModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="QR Code do Painel Admin"
          className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fade-in"
        >
          <div className="bg-m3-surface rounded-3xl p-6 border border-m3-outline-variant/50 shadow-2xl flex flex-col items-center gap-4 max-w-sm w-full relative animate-scale-in">
            <button
              type="button"
              onClick={() => handleSetAdminQrModalOpen(false)}
              aria-label="Fechar Painel Admin"
              className="absolute top-4 right-4 p-1.5 rounded-full hover:bg-m3-container-high text-m3-on-surface-variant hover:text-m3-on-surface transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="text-center space-y-1 pt-1">
              <div className="flex items-center justify-center gap-2">
                <Shield className="w-5 h-5 text-m3-primary" />
                <h2 className="text-base font-bold text-m3-on-surface">QR Admin</h2>
              </div>
              <p className="text-xs text-m3-on-surface-variant">
                Escaneie com seu celular para moderar e acompanhar a sala ({roomMode === 'institutional' ? 'Modo Institucional' : 'Modo Padrão'})
              </p>
            </div>

            <div className="w-full px-3 py-2 rounded-2xl bg-m3-warning-container text-m3-on-warning-container text-[11px] font-medium flex items-center justify-center gap-2 text-center">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {isStreaming
                  ? 'Escudo de Privacidade ativo: transmissão pausada enquanto visível'
                  : 'Escudo de Privacidade: token privado, evite exibir em projetor'}
              </span>
            </div>

            {adminUrl ? (
              <>
                <div className="p-3.5 bg-white rounded-2xl shadow-sm border border-m3-outline-variant/30">
                  <QRCodeSVG value={adminUrl} size={192} fgColor="#101012" bgColor="#ffffff" />
                </div>

                <CopyableLinkRow
                  label="Link privado de administração"
                  value={adminUrl}
                  copied={adminCopy.copied}
                  onCopy={() => adminCopy.copy(adminUrl)}
                  variant="primary"
                />
              </>
            ) : (
              <p className="text-xs py-6 text-center text-m3-on-surface-variant">
                Token de administração ainda não disponível. Aguarde conexão com o servidor.
              </p>
            )}

            <button
              type="button"
              onClick={() => handleSetAdminQrModalOpen(false)}
              className="w-full py-2.5 rounded-full bg-m3-container-high hover:bg-m3-container-highest border border-m3-outline-variant/50 text-m3-on-surface font-medium text-xs m3-state-layer m3-shape-morph cursor-pointer"
            >
              Fechar e retomar
            </button>
          </div>
        </div>
      )}

      {/* Modal de Configurações */}
      <SettingsModal
        isOpen={isSettingsModalOpen}
        onClose={() => setIsSettingsModalOpen(false)}
        isStreaming={isStreaming}
        roomMode={roomMode}
        fps={fps}
        password={password}
        serverIp={serverIp}
        networkInterfaces={networkInterfaces}
        hideWindowOnFullscreen={hideWindowOnFullscreen}
        maxUploadSizeMb={maxUploadSizeMb}
        onChangeRoomMode={setRoomMode}
        onChangeFps={setFps}
        onChangePassword={setPassword}
        onSetNetwork={onSetNetwork}
        onChangeHideWindowOnFullscreen={setHideWindowOnFullscreen}
        onChangeMaxUploadSizeMb={setMaxUploadSizeMb}
      />

      {/* Modal de Ranking & Métricas da Audiência */}
      {isAudienceModalOpen && (
        <AudienceModal
          roomState={roomState}
          onSetRoomLocked={setRoomLocked}
          onKickViewer={kickViewer}
          onClose={() => setIsAudienceModalOpen(false)}
        />
      )}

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
        className="px-6 py-2 text-center text-[11px] font-medium shrink-0 text-m3-on-surface-variant/80 border-t border-m3-outline-variant/45 bg-m3-bg transition-m3"
        style={{ fontFamily: 'var(--font-mono)' }}
      >
        © 2026 ViewSync • by Kellviny
      </footer>
    </div>
  )
}
