'use client'

import { useEffect, useRef, useState } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { type ThemeMode, useThemeMode } from '../hooks/useThemeMode'

interface ThemeSwitcherProps {
  menuPlacement?: 'top' | 'bottom'
  align?: 'left' | 'right'
  compact?: boolean
}

const THEME_OPTIONS: Array<{
  value: ThemeMode
  label: string
  icon: typeof Monitor
}> = [
  { value: 'auto', label: 'Automático', icon: Monitor },
  { value: 'light', label: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', icon: Moon },
]

export const ThemeSwitcher = ({
  menuPlacement = 'bottom',
  align = 'right',
  compact = false,
}: ThemeSwitcherProps) => {
  const { mode, resolvedTheme, setMode } = useThemeMode()
  const [open, setOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!open) return

    const handlePointerDown = (event: MouseEvent | TouchEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('touchstart', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('touchstart', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  const ActiveIcon =
    mode === 'auto' ? (resolvedTheme === 'dark' ? Moon : Sun) : mode === 'dark' ? Moon : Sun

  const currentLabel =
    THEME_OPTIONS.find((opt) => opt.value === mode)?.label ?? 'Automático'

  const placementClass =
    menuPlacement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
  const alignClass = align === 'left' ? 'left-0' : 'right-0'

  return (
    <div ref={containerRef} className="relative inline-flex items-center shrink-0">
      <button
        type="button"
        onClick={(e) => {
          e.stopPropagation()
          setOpen((prev) => !prev)
        }}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label={`Aparência: ${currentLabel}`}
        title={`Aparência: ${currentLabel}`}
        className={`${
          compact ? 'w-9 h-9' : 'w-10 h-10'
        } m3-state-layer m3-shape-morph ${
          open
            ? `${compact ? 'rounded-[12px]' : 'rounded-[14px]'} bg-m3-secondary-container text-m3-on-secondary-container`
            : `${compact ? 'rounded-[18px]' : 'rounded-[20px]'} bg-m3-container-high text-m3-on-surface hover:bg-m3-container-highest`
        } flex items-center justify-center cursor-pointer active:scale-95`}
      >
        <ActiveIcon className="w-[18px] h-[18px]" />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Selecionar aparência"
          className={`absolute ${placementClass} ${alignClass} min-w-[172px] p-1.5 rounded-2xl bg-m3-surface border border-m3-outline-variant/60 shadow-[0_10px_30px_rgba(0,0,0,0.28)] z-[70] animate-scale-in`}
          onClick={(e) => e.stopPropagation()}
        >
          <div className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-m3-on-surface-variant">
            Aparência
          </div>
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon
            const isSelected = mode === option.value
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={isSelected}
                onClick={() => {
                  setMode(option.value)
                  setOpen(false)
                }}
                className={`w-full px-2.5 py-2 rounded-xl text-xs flex items-center justify-between gap-2 m3-state-layer transition-colors duration-150 cursor-pointer ${
                  isSelected
                    ? 'bg-m3-secondary-container text-m3-on-secondary-container font-semibold'
                    : 'text-m3-on-surface hover:bg-m3-container'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span className="truncate">{option.label}</span>
                </span>
                {isSelected && <Check className="w-4 h-4 shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
