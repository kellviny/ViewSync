'use client'

import { useCallback, useEffect, useState } from 'react'
import { useViewerController } from '../src/presentation/hooks/useViewerController'
import { useThemeMode } from '../src/presentation/hooks/useThemeMode'
import { ViewerHeader } from '../src/presentation/components/ViewerHeader'
import { WaitingScreen } from '../src/presentation/components/WaitingScreen'
import { VideoPlayer } from '../src/presentation/components/VideoPlayer'
import { ViewerIdentityModal } from '../src/presentation/components/ViewerIdentityModal'
import { ActionDock, type DrawerResource } from '../src/presentation/components/ActionDock'
import { SideDrawer } from '../src/presentation/components/SideDrawer'

export default function ViewerPage() {
  useThemeMode()

  const {
    isClient,
    isConnected,
    socketId,
    serverOrigin,
    networkName,
    roomState,
    roomMode,
    chatMode,
    chatPaused,
    isAuthenticated,
    hasViewerIdentity,
    viewerName,
    setViewerName,
    viewerEnrollment,
    setViewerEnrollment,
    identityError,
    inputPassword,
    setInputPassword,
    error,
    isFullScreen,
    setIsFullScreen,
    needsForcePlay,
    setNeedsForcePlay,
    videoRef,
    containerRef,
    messages,
    pinnedMessage,
    savedPins,
    unreadChatCount,
    isHandRaised,
    files,
    filesEnabled,
    studentUploadsEnabled,
    maxUploadSizeMb,
    submitViewerIdentity,
    leaveRoom,
    changeIdentity,
    sendMessage,
    toggleHand,
    saveCurrentSlide,
    uploadStudentFile,
    setChatDrawerOpen,
    clearSavedPins,
    forcePlay,
    toggleFullScreen,
  } = useViewerController()

  const [drawerState, setDrawerState] = useState<{
    sessionKey: string
    resource: DrawerResource
  } | null>(null)
  const [waitingNotesOpen, setWaitingNotesOpen] = useState(false)
  const [isDockHovered, setIsDockHovered] = useState(false)
  const [controlsVisible, setControlsVisible] = useState(true)
  const [downloadedFileIds, setDownloadedFileIds] = useState<string[]>([])

  const currentSessionKey =
    roomState?.isStreaming && isAuthenticated
      ? (roomState.config?.producerId ?? 'live')
      : null

  const effectiveDockHovered = currentSessionKey ? isDockHovered : false

  const activeDrawer: DrawerResource | null =
    currentSessionKey && drawerState?.sessionKey === currentSessionKey
      ? drawerState.resource
      : null

  useEffect(() => {
    setChatDrawerOpen(activeDrawer === 'chat')
  }, [activeDrawer, setChatDrawerOpen])

  const handleMarkFileDownloaded = useCallback((fileId: string) => {
    setDownloadedFileIds((prev) => (prev.includes(fileId) ? prev : [...prev, fileId]))
  }, [])

  if (!isClient) return null

  const currentUserIds = [socketId ?? '', viewerEnrollment].filter(Boolean)

  const handleToggleDrawer = (resource: DrawerResource) => {
    if (!currentSessionKey) return
    setDrawerState((prev) =>
      prev && prev.sessionKey === currentSessionKey && prev.resource === resource
        ? null
        : { sessionKey: currentSessionKey, resource }
    )
  }

  const handleLeaveRoom = () => {
    setDrawerState(null)
    setWaitingNotesOpen(false)
    setIsDockHovered(false)
    setControlsVisible(true)
    leaveRoom()
  }

  const handleChangeIdentity = () => {
    setDrawerState(null)
    setWaitingNotesOpen(false)
    setIsDockHovered(false)
    setControlsVisible(true)
    changeIdentity()
  }

  const sharedDrawerProps = {
    isOpen: activeDrawer !== null,
    activeResource: activeDrawer ?? 'chat',
    onClose: () => setDrawerState(null),
    viewerName,
    viewerEnrollment,
    currentUserIds,
    messages,
    pinnedMessage,
    chatMode,
    chatPaused,
    onSendMessage: sendMessage,
    isHandRaised,
    onToggleHand: toggleHand,
    files,
    filesEnabled,
    serverOrigin,
    studentUploadsEnabled,
    maxUploadSizeMb,
    onUploadStudentFile: uploadStudentFile,
    downloadedFileIds,
    onMarkFileDownloaded: handleMarkFileDownloaded,
    savedPins,
    onClearPins: clearSavedPins,
  } as const

  // Estado 1: Portaria Material 3 (identificação do participante)
  if (!hasViewerIdentity) {
    return (
      <ViewerIdentityModal
        roomMode={roomMode}
        viewerEnrollment={viewerEnrollment}
        viewerName={viewerName}
        error={identityError || error}
        passwordValue={inputPassword}
        roomHasPassword={roomState?.config?.hasPassword ?? false}
        isStreaming={roomState?.isStreaming ?? false}
        isConnected={isConnected}
        networkName={networkName}
        onEnrollmentChange={setViewerEnrollment}
        onNameChange={setViewerName}
        onPasswordChange={setInputPassword}
        onContinue={submitViewerIdentity}
      />
    )
  }

  // Estado 2: Sala de espera calma M3 (aguardando anfitrião ou após encerramento, com acesso ao Caderno)
  if (!roomState?.isStreaming || !isAuthenticated) {
    return (
      <div className="relative min-h-[100dvh] w-full bg-m3-bg flex flex-col overflow-x-hidden text-m3-on-surface select-none">
        <ViewerHeader
          isConnected={isConnected}
          isStreaming={roomState?.isStreaming ?? false}
          networkName={networkName}
          viewerName={viewerName}
        />

        <main className="relative z-10 flex-1 flex items-center justify-center py-8">
          <WaitingScreen
            viewerName={viewerName}
            viewerEnrollment={viewerEnrollment}
            roomMode={roomMode}
            isConnected={isConnected}
            isStreaming={roomState?.isStreaming ?? false}
            onChangeIdentity={handleChangeIdentity}
            onOpenNotes={() => setWaitingNotesOpen(true)}
          />
        </main>

        <footer className="relative z-10 py-4 text-center text-[11px] font-medium text-m3-on-surface-variant px-4">
          ViewSync • Rede Local 100% Offline
        </footer>

        <SideDrawer
          isOpen={waitingNotesOpen}
          activeResource="notes"
          mode="overlay"
          onClose={() => setWaitingNotesOpen(false)}
          viewerName={viewerName}
          savedPins={savedPins}
          onClearPins={clearSavedPins}
        />
      </div>
    )
  }

  // Estado 3: Palco enquadrado + Barra de controle separada + Drawer lado a lado (M3 Expressive)
  return (
    <div className="vs-viewer-shell">
      <main
        className={`vs-viewer-content ${
          !isFullScreen && activeDrawer !== null ? 'has-side-panel' : ''
        }`}
      >
        <div className="vs-stage-slot">
          <VideoPlayer
            videoRef={videoRef}
            containerRef={containerRef}
            isConnected={isConnected}
            isStreamActive={Boolean(roomState?.isStreaming && isAuthenticated)}
            viewerCount={roomState?.connectedCount ?? 0}
            isFullScreen={isFullScreen}
            needsForcePlay={needsForcePlay}
            keepControlsVisible={activeDrawer !== null || effectiveDockHovered}
            onControlsVisibilityChange={setControlsVisible}
            onFullScreenChange={setIsFullScreen}
            onNeedsForcePlayChange={setNeedsForcePlay}
            onToggleFullScreen={toggleFullScreen}
            onForcePlay={forcePlay}
            drawer={
              isFullScreen ? (
                <SideDrawer mode="fullscreen-overlay" {...sharedDrawerProps} />
              ) : null
            }
          >
            {isFullScreen ? (
              <ActionDock
                variant="fullscreen"
                isStreaming={roomState?.isStreaming ?? false}
                viewerCount={roomState?.connectedCount ?? 0}
                viewerName={viewerName}
                activeDrawer={activeDrawer}
                onToggleDrawer={handleToggleDrawer}
                onSaveSlide={saveCurrentSlide}
                unreadChatCount={unreadChatCount}
                filesCount={files.length}
                filesEnabled={filesEnabled}
                onLeaveRoom={handleLeaveRoom}
                visible={controlsVisible}
                onHoverChange={setIsDockHovered}
              />
            ) : null}
          </VideoPlayer>
        </div>

        {!isFullScreen && <SideDrawer mode="docked" {...sharedDrawerProps} />}
      </main>

      {!isFullScreen && (
        <ActionDock
          variant="bar"
          isStreaming={roomState?.isStreaming ?? false}
          viewerCount={roomState?.connectedCount ?? 0}
          viewerName={viewerName}
          activeDrawer={activeDrawer}
          onToggleDrawer={handleToggleDrawer}
          onSaveSlide={saveCurrentSlide}
          unreadChatCount={unreadChatCount}
          filesCount={files.length}
          filesEnabled={filesEnabled}
          onLeaveRoom={handleLeaveRoom}
        />
      )}
    </div>
  )
}
