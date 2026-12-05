'use client'

import { useCallback, useEffect, useState } from 'react'
import { useViewerController } from '../src/presentation/hooks/useViewerController'
import { ViewerHeader } from '../src/presentation/components/ViewerHeader'
import { WaitingScreen } from '../src/presentation/components/WaitingScreen'
import { VideoPlayer } from '../src/presentation/components/VideoPlayer'
import { ViewerIdentityModal } from '../src/presentation/components/ViewerIdentityModal'
import { ActionDock } from '../src/presentation/components/ActionDock'
import { SideDrawer } from '../src/presentation/components/SideDrawer'

export default function ViewerPage() {
  const {
    isClient,
    isConnected,
    isInstitutional,
    networkName,
    roomState,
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
    resetViewerIdentity,
    forcePlay,
    toggleFullScreen,
  } = useViewerController()

  const [isDrawerOpen, setIsDrawerOpen] = useState(false)
  const [statusMessage, setStatusMessage] = useState('')

  const isLiveWatchReady = Boolean(hasViewerIdentity && roomState?.isStreaming && isAuthenticated)
  const effectiveDrawerOpen = isLiveWatchReady && isDrawerOpen

  const handleToggleFullScreen = useCallback(() => {
    toggleFullScreen()
    setStatusMessage(isFullScreen ? 'Saiu da tela cheia' : 'Tela cheia ativada')
  }, [isFullScreen, toggleFullScreen])

  const handleToggleDrawer = useCallback(() => {
    setIsDrawerOpen((prev) => {
      const next = !prev
      setStatusMessage(next ? 'Detalhes da sala abertos' : 'Detalhes da sala fechados')
      return next
    })
  }, [])

  const handleLeaveOrSwitchIdentity = useCallback(() => {
    setIsDrawerOpen(false)
    resetViewerIdentity()
    setStatusMessage('Identificação aberta para edição')
  }, [resetViewerIdentity])

  // Atalho de teclado 'F' para alternar Tela Cheia durante a aula ao vivo
  useEffect(() => {
    if (!isLiveWatchReady) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey || event.repeat) return
      const target = event.target as HTMLElement | null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      if (event.key === 'f' || event.key === 'F') {
        event.preventDefault()
        handleToggleFullScreen()
      }
    }

    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [isLiveWatchReady, handleToggleFullScreen])

  if (!isClient) return null

  return (
    <div
      data-mode={isInstitutional ? 'institutional' : 'normal'}
      className="h-dvh w-full bg-[var(--m3-surface)] text-[var(--m3-on-surface)] flex flex-col overflow-hidden"
    >
      {!isFullScreen && (
        <ViewerHeader
          isConnected={isConnected}
          isStreaming={roomState?.isStreaming ?? false}
          isInstitutional={isInstitutional}
          networkName={networkName}
          hasViewerIdentity={hasViewerIdentity}
          viewerName={viewerName}
          viewerEnrollment={viewerEnrollment}
          onSwitchIdentity={handleLeaveOrSwitchIdentity}
        />
      )}

      {!hasViewerIdentity ? (
        <main className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center py-6">
          <ViewerIdentityModal
            isInstitutional={isInstitutional}
            isConnected={isConnected}
            isStreaming={roomState?.isStreaming ?? false}
            connectedCount={roomState?.connectedCount ?? 0}
            viewerEnrollment={viewerEnrollment}
            viewerName={viewerName}
            error={identityError || error}
            passwordValue={inputPassword}
            roomHasPassword={roomState?.config?.hasPassword ?? false}
            onEnrollmentChange={setViewerEnrollment}
            onNameChange={setViewerName}
            onPasswordChange={setInputPassword}
            onContinue={submitViewerIdentity}
          />
        </main>
      ) : !roomState?.isStreaming || !isAuthenticated ? (
        <main className="flex-1 min-h-0 overflow-y-auto flex items-center justify-center py-6">
          <WaitingScreen
            viewerName={viewerName}
            viewerEnrollment={viewerEnrollment}
            isInstitutional={isInstitutional}
            isConnected={isConnected}
            isAuthenticating={Boolean(roomState?.isStreaming && !isAuthenticated)}
            networkName={networkName}
            connectedCount={roomState?.connectedCount ?? 0}
            onResetIdentity={handleLeaveOrSwitchIdentity}
          />
        </main>
      ) : (
        <main
          ref={containerRef}
          className="flex-1 min-h-0 flex flex-col bg-[var(--m3-surface)] overflow-hidden"
        >
          {/* Stage + SideDrawer Flex Row (video shrinks gracefully on desktop when drawer opens) */}
          <div className="flex-1 min-h-0 flex flex-row overflow-hidden relative">
            <VideoPlayer
              videoRef={videoRef}
              isFullScreen={isFullScreen}
              needsForcePlay={needsForcePlay}
              onForcePlay={forcePlay}
              onDoubleClickStage={handleToggleFullScreen}
            />

            <SideDrawer
              isOpen={effectiveDrawerOpen}
              isConnected={isConnected}
              isStreaming={roomState?.isStreaming ?? false}
              isInstitutional={isInstitutional}
              connectedCount={roomState?.connectedCount ?? 0}
              networkName={networkName}
              viewerName={viewerName}
              viewerEnrollment={viewerEnrollment}
              onSwitchIdentity={handleLeaveOrSwitchIdentity}
              onClose={() => {
                setIsDrawerOpen(false)
                setStatusMessage('Detalhes da sala fechados')
              }}
            />
          </div>

          <ActionDock
            connectedCount={roomState?.connectedCount ?? 0}
            networkName={networkName}
            isFullScreen={isFullScreen}
            isDrawerOpen={effectiveDrawerOpen}
            statusMessage={statusMessage}
            onToggleFullScreen={handleToggleFullScreen}
            onToggleDrawer={handleToggleDrawer}
            onLeaveRoom={handleLeaveOrSwitchIdentity}
          />
        </main>
      )}
    </div>
  )
}
