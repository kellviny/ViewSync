'use client'

import { useState } from 'react'
import { useViewerController } from '../src/presentation/hooks/useViewerController'
import { ViewerHeader } from '../src/presentation/components/ViewerHeader'
import { WaitingScreen } from '../src/presentation/components/WaitingScreen'
import { VideoPlayer } from '../src/presentation/components/VideoPlayer'
import { ViewerIdentityModal } from '../src/presentation/components/ViewerIdentityModal'
import { ActionDock, type DrawerResource } from '../src/presentation/components/ActionDock'
import { SideDrawer } from '../src/presentation/components/SideDrawer'

export default function ViewerPage() {
  const {
    isClient,
    isConnected,
    networkName,
    roomState,
    roomMode,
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
    needsForcePlay,
    videoRef,
    containerRef,
    submitViewerIdentity,
    leaveRoom,
    changeIdentity,
    forcePlay,
    toggleFullScreen,
  } = useViewerController()

  const [drawerState, setDrawerState] = useState<{
    sessionKey: string
    resource: DrawerResource
  } | null>(null)

  if (!isClient) return null

  const currentSessionKey = roomState?.isStreaming
    ? (roomState.config?.producerId ?? 'live')
    : null

  const activeDrawer: DrawerResource | null =
    currentSessionKey && drawerState?.sessionKey === currentSessionKey
      ? drawerState.resource
      : null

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
    leaveRoom()
  }

  const handleChangeIdentity = () => {
    setDrawerState(null)
    changeIdentity()
  }

  // Estado 1: Portaria Material 3 (identificação do aluno)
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

  // Estado 2: Sala de espera calma M3 (aguardando professor ou autenticando entrada)
  if (!roomState?.isStreaming || !isAuthenticated) {
    return (
      <div className="relative min-h-[100dvh] w-full bg-vs-surface-dim flex flex-col overflow-x-hidden text-vs-text-primary select-none">
        {/* Luzes sutis de fundo M3 */}
        <div className="fixed inset-0 overflow-hidden pointer-events-none">
          <div className="absolute -top-40 -left-40 w-96 h-96 bg-vs-primary/10 rounded-full blur-3xl" />
          <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-vs-primary-container/15 rounded-full blur-3xl" />
        </div>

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
          />
        </main>

        <footer className="relative z-10 py-4 text-center text-[11px] font-medium text-white/35 px-4">
          ViewSync • Rede Local 100% Offline
        </footer>
      </div>
    )
  }

  // Estado 3: Palco de vídeo focado estilo Google Meet / LanView (sem header/footer pesados)
  return (
    <div className="fixed inset-0 bg-vs-surface-dim flex flex-col overflow-hidden text-vs-text-primary select-none">
      <main
        className={`relative flex-1 w-full h-full flex overflow-hidden ${
          isFullScreen ? 'p-0' : 'p-1.5 sm:p-3'
        }`}
      >
        <VideoPlayer
          videoRef={videoRef}
          containerRef={containerRef}
          isConnected={isConnected}
          isFullScreen={isFullScreen}
          needsForcePlay={needsForcePlay}
          keepControlsVisible={activeDrawer !== null}
          onToggleFullScreen={toggleFullScreen}
          onForcePlay={forcePlay}
          drawer={
            <SideDrawer
              isOpen={activeDrawer !== null}
              activeResource={activeDrawer ?? 'chat'}
              onClose={() => setDrawerState(null)}
              viewerName={viewerName}
            />
          }
        >
          <ActionDock
            isStreaming={roomState?.isStreaming ?? false}
            viewerCount={roomState?.connectedCount ?? 0}
            activeDrawer={activeDrawer}
            onToggleDrawer={handleToggleDrawer}
            onLeaveRoom={handleLeaveRoom}
          />
        </VideoPlayer>
      </main>
    </div>
  )
}
