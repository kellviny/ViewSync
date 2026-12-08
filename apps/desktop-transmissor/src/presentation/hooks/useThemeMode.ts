import { useCallback, useEffect, useState } from 'react'

export type ThemeMode = 'auto' | 'light' | 'dark'
export type ResolvedTheme = 'light' | 'dark'

const STORAGE_KEY = 'vs_host_theme_mode'

const isThemeMode = (value: string | null): value is ThemeMode =>
  value === 'auto' || value === 'light' || value === 'dark'

const readStoredThemeMode = (): ThemeMode => {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    return isThemeMode(raw) ? raw : 'auto'
  } catch {
    return 'auto'
  }
}

const getSystemPrefersDark = (): boolean => {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return true
  }
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

const resolveTheme = (mode: ThemeMode, systemPrefersDark: boolean): ResolvedTheme => {
  if (mode === 'light' || mode === 'dark') return mode
  return systemPrefersDark ? 'dark' : 'light'
}

const applyThemeToDom = (resolved: ResolvedTheme) => {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.theme = resolved
  document.documentElement.style.colorScheme = resolved
}

export const useThemeMode = () => {
  const [themeMode, setThemeModeState] = useState<ThemeMode>(readStoredThemeMode)
  const [systemPrefersDark, setSystemPrefersDark] = useState<boolean>(getSystemPrefersDark)

  const resolvedTheme: ResolvedTheme = resolveTheme(themeMode, systemPrefersDark)

  useEffect(() => {
    applyThemeToDom(resolvedTheme)
  }, [resolvedTheme])

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')

    const handleChange = (event: MediaQueryListEvent) => {
      setSystemPrefersDark(event.matches)
    }

    setSystemPrefersDark(media.matches)

    if (typeof media.addEventListener === 'function') {
      media.addEventListener('change', handleChange)
      return () => media.removeEventListener('change', handleChange)
    }

    media.addListener(handleChange)
    return () => media.removeListener(handleChange)
  }, [])

  const setThemeMode = useCallback((nextMode: ThemeMode) => {
    setThemeModeState(nextMode)
    try {
      window.localStorage.setItem(STORAGE_KEY, nextMode)
    } catch {
      // Ignora falha de armazenamento em ambientes restritos
    }
  }, [])

  return {
    themeMode,
    resolvedTheme,
    setThemeMode,
  }
}
