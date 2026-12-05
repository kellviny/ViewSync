import { X } from 'lucide-react'
import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'

export type ModalDialogProps = {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  icon?: ReactNode
  maxWidthClass?: string
  children: ReactNode
}

const isPointOutsideRect = (clientX: number, clientY: number, rect: DOMRect): boolean => {
  return (
    clientX < rect.left ||
    clientX > rect.right ||
    clientY < rect.top ||
    clientY > rect.bottom
  )
}

export const ModalDialog = ({
  open,
  onClose,
  title,
  subtitle,
  icon,
  maxWidthClass = 'max-w-md',
  children,
}: ModalDialogProps) => {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const onCloseRef = useRef(onClose)
  const pressedOutsideRef = useRef(false)
  const titleId = useId()
  const subtitleId = useId()

  onCloseRef.current = onClose

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    dialog.setAttribute('closedby', 'any')

    const handleNativeClose = () => {
      dialog.returnValue = ''
      onCloseRef.current()
    }

    dialog.addEventListener('close', handleNativeClose)

    const supportsClosedBy =
      typeof HTMLDialogElement !== 'undefined' && 'closedBy' in HTMLDialogElement.prototype

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target !== dialog) {
        pressedOutsideRef.current = false
        return
      }
      pressedOutsideRef.current = isPointOutsideRect(
        event.clientX,
        event.clientY,
        dialog.getBoundingClientRect(),
      )
    }

    const handlePointerUp = (event: PointerEvent) => {
      if (!pressedOutsideRef.current) return
      pressedOutsideRef.current = false
      if (event.target !== dialog) return
      if (
        isPointOutsideRect(event.clientX, event.clientY, dialog.getBoundingClientRect()) &&
        dialog.open
      ) {
        dialog.close()
      }
    }

    if (!supportsClosedBy) {
      dialog.addEventListener('pointerdown', handlePointerDown)
      dialog.addEventListener('pointerup', handlePointerUp)
    }

    return () => {
      dialog.removeEventListener('close', handleNativeClose)
      if (!supportsClosedBy) {
        dialog.removeEventListener('pointerdown', handlePointerDown)
        dialog.removeEventListener('pointerup', handlePointerUp)
      }
    }
  }, [])

  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return

    if (open) {
      if (!dialog.open) {
        dialog.showModal()
      }
    } else if (dialog.open) {
      dialog.close()
    }
  }, [open])

  useEffect(() => {
    const dialog = dialogRef.current
    return () => {
      if (dialog?.open) {
        dialog.close()
      }
    }
  }, [])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      aria-describedby={subtitle ? subtitleId : undefined}
      className={`m3-dialog w-[calc(100%-2rem)] ${maxWidthClass} text-left`}
    >
      {open && (
        <div className="flex flex-col max-h-[min(88vh,760px)]">
          <div className="flex items-start justify-between gap-3 px-6 pt-5 pb-4 border-b border-[var(--m3-outline-variant)]/45 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              {icon && (
                <div
                  aria-hidden="true"
                  className="w-9 h-9 rounded-full bg-[var(--m3-primary-container)] text-[var(--m3-on-primary-container)] flex items-center justify-center shrink-0"
                >
                  {icon}
                </div>
              )}
              <div className="min-w-0">
                <h1
                  id={titleId}
                  className="text-base font-semibold tracking-tight text-[var(--m3-on-surface)] truncate"
                >
                  {title}
                </h1>
                {subtitle && (
                  <p
                    id={subtitleId}
                    className="text-xs text-[var(--m3-on-surface-variant)] mt-0.5"
                  >
                    {subtitle}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar janela"
              className="m3-interactive w-8 h-8 rounded-full flex items-center justify-center text-[var(--m3-on-surface-variant)] hover:bg-[var(--m3-surface-container-highest)] hover:text-[var(--m3-on-surface)] shrink-0 cursor-pointer"
            >
              <X aria-hidden="true" className="w-4 h-4" />
            </button>
          </div>

          <div className="px-6 py-5 overflow-y-auto">{children}</div>
        </div>
      )}
    </dialog>
  )
}
