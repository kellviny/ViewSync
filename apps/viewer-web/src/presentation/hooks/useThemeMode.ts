'use client'

import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'auto' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const THEME_STORAGE_KEY = 'vs_theme_mode'
const THEME_CHANGE_EVENT = 'vs-theme-mode-change'

const isValidThemeMode = (value: unknown): value is ThemeMode =>
  value === 'auto' || value === 'light' || value === 'dark'

const readStoredMode = (): ThemeMode => {
  if (typeof window === 'undefined') return 'auto'
  try {
    const raw = localStorage.getItem(THEME_STORAGE_KEY)
    return isValidThemeMode(raw) ? raw : 'auto'
  } catch {
    return 'auto'
  }
}

const getSystemPrefersDark = (): boolean => {
  if (typeof window === 'undefined' || !window.matchMedia) return true
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const resolveTheme = (mode: ThemeMode, systemPrefersDark: boolean): ResolvedTheme =>
  mode === 'auto' ? (systemPrefersDark ? 'dark' : 'light') : mode

const applyThemeToDom = (resolved: ResolvedTheme): void => {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = resolved

  const color = resolved === 'light' ? '#F8FAFD' : '#1B1B1B'
  const metaTags = document.querySelectorAll('meta[name="theme-color"]')
  metaTags.forEach((tag) => {
    tag.setAttribute('content', color)
  })
}

export const useThemeMode = () => {
  const [mode, setModeState] = useState<ThemeMode>(() => readStoredMode())
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(() => getSystemPrefersDark())

  const resolvedTheme = resolveTheme(mode, systemPrefersDark)

  useEffect(() => {
    applyThemeToDom(resolvedTheme)
  }, [resolvedTheme])

  useEffect(() => {
    if (typeof window === 'undefined') return

    const mql = window.matchMedia?.('(prefers-color-scheme: dark)')
    const handleMediaChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches)
    }

    const handleStorage = (event: StorageEvent) => {
      if (event.key === THEME_STORAGE_KEY) {
        setModeState(isValidThemeMode(event.newValue) ? event.newValue : 'auto')
      }
    }

    const handleCustomSync = (event: Event) => {
      const next = (event as CustomEvent<ThemeMode>).detail
      if (isValidThemeMode(next)) {
        setModeState(next)
      }
    }

    if (mql) {
      if (typeof mql.addEventListener === 'function') {
        mql.addEventListener('change', handleMediaChange)
      } else {
        mql.addListener(handleMediaChange)
      }
    }
    window.addEventListener('storage', handleStorage)
    window.addEventListener(THEME_CHANGE_EVENT, handleCustomSync)

    return () => {
      if (mql) {
        if (typeof mql.removeEventListener === 'function') {
          mql.removeEventListener('change', handleMediaChange)
        } else {
          mql.removeListener(handleMediaChange)
        }
      }
      window.removeEventListener('storage', handleStorage)
      window.removeEventListener(THEME_CHANGE_EVENT, handleCustomSync)
    }
  }, [])

  const setMode = useCallback((nextMode: ThemeMode) => {
    setModeState(nextMode)
    try {
      localStorage.setItem(THEME_STORAGE_KEY, nextMode)
    } catch {
      // Ignora erro em modo privado
    }
    applyThemeToDom(resolveTheme(nextMode, getSystemPrefersDark()))
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent<ThemeMode>(THEME_CHANGE_EVENT, { detail: nextMode }))
    }
  }, [])

  return {
    mode,
    resolvedTheme,
    setMode,
  }
}
