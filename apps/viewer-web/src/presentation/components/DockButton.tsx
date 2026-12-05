import type React from 'react'

export type DockButtonVariant = 'default' | 'primary' | 'warning' | 'danger' | 'success'

interface DockButtonProps {
  icon: React.ReactNode
  label: string
  onClick: (event: React.MouseEvent<HTMLButtonElement>) => void
  active?: boolean
  variant?: DockButtonVariant
  badge?: number | string
  disabled?: boolean
  className?: string
}

export const DockButton = ({
  icon,
  label,
  onClick,
  active = false,
  variant = 'default',
  badge,
  disabled = false,
  className = '',
}: DockButtonProps) => {
  const getVariantStyles = () => {
    if (disabled) {
      return 'bg-white/5 text-white/30 cursor-not-allowed'
    }

    switch (variant) {
      case 'warning':
        return active
          ? 'bg-vs-hand text-black font-semibold shadow-lg shadow-vs-hand/30 scale-105'
          : 'bg-vs-surface-container-high hover:bg-vs-hand/20 text-vs-hand hover:text-white'

      case 'primary':
        return active
          ? 'bg-vs-primary text-vs-on-primary font-semibold shadow-lg shadow-vs-primary/30'
          : 'bg-vs-surface-container-high hover:bg-vs-surface-container text-white'

      case 'danger':
        return 'bg-vs-danger/15 hover:bg-vs-danger/30 text-vs-danger hover:text-white border border-vs-danger/30'

      case 'success':
        return active
          ? 'bg-vs-live text-black font-semibold shadow-lg shadow-vs-live/30'
          : 'bg-vs-surface-container-high hover:bg-vs-live/20 text-vs-live'

      case 'default':
      default:
        return active
          ? 'bg-vs-primary text-vs-on-primary font-medium shadow-lg shadow-vs-primary/30'
          : 'bg-white/5 hover:bg-white/15 text-vs-text-primary hover:text-white'
    }
  }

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
        className={`w-11 h-11 rounded-full flex items-center justify-center transition-all duration-200 active:scale-95 cursor-pointer ${getVariantStyles()} ${className}`}
      >
        {icon}

        {badge !== undefined && Number(badge) > 0 && (
          <span className="absolute -top-1 -right-1 px-1.5 min-w-[18px] h-[18px] rounded-full bg-vs-danger text-black text-[10px] font-bold flex items-center justify-center shadow-md animate-scale-in">
            {badge}
          </span>
        )}
      </button>

      {/* Tooltip Material 3 */}
      <div className="hidden sm:block absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-vs-surface-container-high border border-white/10 text-white text-xs font-medium whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 shadow-lg z-50">
        {label}
      </div>
    </div>
  )
}
