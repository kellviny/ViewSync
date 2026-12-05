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
      return 'bg-[#28292c]/60 text-[#9aa0a6]/50 cursor-not-allowed'
    }

    switch (variant) {
      case 'warning':
        return active
          ? 'bg-[#332b14] text-[#fdd663] font-semibold'
          : 'bg-[#28292c] hover:bg-[#35373b] text-[#fdd663]'

      case 'primary':
        return active
          ? 'bg-[#a8c7fa] text-[#062e6f] font-semibold'
          : 'bg-[#28292c] hover:bg-[#35373b] text-[#e3e3e3]'

      case 'danger':
        return 'bg-[#ea4335] hover:bg-[#d93025] text-white'

      case 'success':
        return active
          ? 'bg-[#004a77] text-[#c2e7ff] font-semibold'
          : 'bg-[#28292c] hover:bg-[#35373b] text-[#e3e3e3]'

      case 'default':
      default:
        return active
          ? 'bg-[#a8c7fa] text-[#062e6f] font-medium'
          : 'bg-[#28292c] hover:bg-[#35373b] text-[#e3e3e3]'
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
        className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full flex items-center justify-center transition-colors duration-200 active:scale-95 cursor-pointer ${getVariantStyles()} ${className}`}
      >
        {icon}

        {badge !== undefined && Number(badge) > 0 && (
          <span className="absolute -top-1 -right-1 px-1 min-w-[16px] h-4 sm:min-w-[18px] sm:h-[18px] rounded-full bg-[#ea4335] text-white text-[10px] font-bold flex items-center justify-center shadow-sm animate-scale-in">
            {badge}
          </span>
        )}
      </button>

      {/* Tooltip Material 3 */}
      <div className="hidden sm:block absolute -top-10 left-1/2 -translate-x-1/2 px-2.5 py-1 rounded-lg bg-[#28292c] border border-white/10 text-[#e3e3e3] text-xs font-medium whitespace-nowrap opacity-0 pointer-events-none group-hover:opacity-100 transition-opacity duration-150 shadow-md z-50">
        {label}
      </div>
    </div>
  )
}
