import { useEffect, useRef, useState } from 'react'
import { Check, Monitor, Moon, Sun } from 'lucide-react'
import { type ThemeMode, useThemeMode } from '../hooks/useThemeMode'

interface ThemeSwitcherProps {
  menuPlacement?: 'top' | 'bottom'
  align?: 'left' | 'right'
  className?: string
}

const THEME_OPTIONS: {
  value: ThemeMode
  label: string
  shortLabel: string
  icon: typeof Monitor
}[] = [
  { value: 'auto', label: 'Automático', shortLabel: 'Auto', icon: Monitor },
  { value: 'light', label: 'Claro', shortLabel: 'Claro', icon: Sun },
  { value: 'dark', label: 'Escuro', shortLabel: 'Escuro', icon: Moon },
]

export const ThemeSwitcher = ({
  menuPlacement = 'bottom',
  align = 'right',
  className = '',
}: ThemeSwitcherProps) => {
  const { themeMode, resolvedTheme, setThemeMode } = useThemeMode()
  const [isOpen, setIsOpen] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  const activeOption = THEME_OPTIONS.find((opt) => opt.value === themeMode) ?? THEME_OPTIONS[0]
  const TriggerIcon =
    themeMode === 'auto'
      ? Monitor
      : resolvedTheme === 'light'
        ? Sun
        : Moon

  const placementClass = menuPlacement === 'top' ? 'bottom-full mb-2' : 'top-full mt-2'
  const alignClass = align === 'left' ? 'left-0' : 'right-0'

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-label={`Aparência: ${activeOption.label}`}
        title={`Tema: ${activeOption.label}`}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-m3-container hover:bg-m3-container-high border border-m3-outline-variant/50 text-m3-on-surface m3-state-layer m3-shape-morph cursor-pointer active:scale-95"
      >
        <TriggerIcon className="w-3.5 h-3.5 shrink-0 text-m3-primary" />
        <span>{activeOption.shortLabel}</span>
      </button>

      {isOpen && (
        <div
          role="menu"
          aria-label="Selecionar tema da interface"
          className={`absolute ${placementClass} ${alignClass} z-50 w-44 rounded-2xl bg-m3-surface border border-m3-outline-variant/60 shadow-xl p-1.5 space-y-0.5 animate-scale-in`}
        >
          {THEME_OPTIONS.map((option) => {
            const Icon = option.icon
            const selected = themeMode === option.value
            return (
              <button
                key={option.value}
                type="button"
                role="menuitemradio"
                aria-checked={selected}
                onClick={() => {
                  setThemeMode(option.value)
                  setIsOpen(false)
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl text-xs font-medium m3-state-layer transition-m3 cursor-pointer ${
                  selected
                    ? 'bg-m3-secondary-container text-m3-on-secondary-container font-semibold'
                    : 'text-m3-on-surface hover:bg-m3-container'
                }`}
              >
                <span className="flex items-center gap-2 min-w-0">
                  <Icon
                    className={`w-3.5 h-3.5 shrink-0 ${
                      selected ? 'text-m3-on-secondary-container' : 'text-m3-on-surface-variant'
                    }`}
                  />
                  <span className="truncate">{option.label}</span>
                </span>
                {selected && <Check className="w-3.5 h-3.5 shrink-0" />}
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
