import type React from 'react'

export type DockButtonVariant = 'default' | 'primary' | 'warning' | 'danger' | 'success'
export type DockButtonBadgeTone = 'danger' | 'neutral'

interface DockButtonProps {
  icon: React.ReactNode
  label: string
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void
  active?: boolean
  variant?: DockButtonVariant
  badge?: number | string
  badgeTone?: DockButtonBadgeTone
  disabled?: boolean
  inFullscreen?: boolean
  className?: string
}

export const DockButton = ({
  icon,
  label,
  onClick,
  active = false,
  variant = 'default',
  badge,
  badgeTone = 'danger',
  disabled = false,
  inFullscreen = false,
  className = '',
}: DockButtonProps) => {
  const getVariantStyles = () => {
    if (disabled) {
      return inFullscreen
        ? 'bg-white/10 text-white/40 cursor-not-allowed'
        : 'bg-m3-container-high/60 text-m3-on-surface-variant/50 cursor-not-allowed'
    }

    if (inFullscreen) {
      switch (variant) {
        case 'warning':
          return active
            ? 'bg-m3-secondary-container text-m3-on-secondary-container font-semibold'
            : 'bg-white/10 hover:bg-white/20 text-white'
        case 'primary':
        case 'default':
          return active
            ? 'bg-m3-primary text-m3-on-primary font-semibold'
            : 'bg-white/10 hover:bg-white/20 text-white'
        case 'danger':
          return 'bg-m3-danger text-m3-on-danger'
        case 'success':
          return active
            ? 'bg-m3-tertiary-container text-m3-on-tertiary-container font-semibold'
            : 'bg-white/10 hover:bg-white/20 text-white'
      }
    }

    switch (variant) {
      case 'warning':
        return active
          ? 'bg-m3-secondary-container text-m3-on-secondary-container font-semibold'
          : 'bg-m3-container-highest text-m3-on-surface'

      case 'primary':
      case 'default':
        return active
          ? 'bg-m3-primary text-m3-on-primary font-semibold'
          : 'bg-m3-container-highest text-m3-on-surface'

      case 'danger':
        return 'bg-m3-danger text-m3-on-danger'

      case 'success':
        return active
          ? 'bg-m3-tertiary-container text-m3-on-tertiary-container font-semibold'
          : 'bg-m3-container-highest text-m3-on-surface'
    }
  }

  const shapeClass = inFullscreen
    ? active
      ? 'rounded-[12px]'
      : 'rounded-[18px]'
    : active
    ? 'rounded-[14px]'
    : 'rounded-[22px]'
  const sizeClass = inFullscreen ? 'w-9 h-9' : 'w-9 h-9 sm:w-11 sm:h-11'
  const badgeColorClass =
    badgeTone === 'neutral'
      ? 'bg-m3-secondary-container text-m3-on-secondary-container'
      : 'bg-m3-danger text-white'
  const badgeRingClass = inFullscreen ? 'ring-2 ring-[#141416]' : 'ring-2 ring-m3-bg'

  return (
    <div className="relative group flex items-center justify-center shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          onClick(e)
        }}
        disabled={disabled}
        aria-label={label}
        aria-pressed={active}
        title={label}
        className={`${sizeClass} ${shapeClass} m3-state-layer m3-shape-morph flex items-center justify-center active:scale-95 cursor-pointer ${getVariantStyles()} ${className}`}
      >
        {icon}
      </button>

      {badge !== undefined && Number(badge) > 0 && (
        <span
          aria-hidden="true"
          className={`pointer-events-none absolute -top-1 -right-1 px-1 min-w-[18px] h-[18px] rounded-full ${badgeColorClass} ${badgeRingClass} text-[10px] font-bold flex items-center justify-center shadow-sm animate-scale-in tabular-nums`}
        >
          {badge}
        </span>
      )}

      {/* Tooltip Material 3 */}
      <div
        className={`hidden sm:block absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg text-xs font-medium whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 shadow-md z-50 ${
          inFullscreen
            ? 'bg-[#202124] border border-white/10 text-white'
            : 'bg-m3-container-highest border border-m3-outline-variant/50 text-m3-on-surface'
        }`}
      >
        {label}
      </div>
    </div>
  )
}
