import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Gerencia estado transitório de cópia para área de transferência com feedback inline.
 */
export const useCopyFeedback = (durationMs = 2000) => {
  const [copied, setCopied] = useState(false)
  const timerRef = useRef<number | null>(null)

  useEffect(() => {
    return () => {
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
      }
    }
  }, [])

  const copy = useCallback(
    (text: string) => {
      if (!text) return
      navigator.clipboard
        .writeText(text)
        .then(() => {
          setCopied(true)
          if (timerRef.current !== null) {
            window.clearTimeout(timerRef.current)
          }
          timerRef.current = window.setTimeout(() => setCopied(false), durationMs)
        })
        .catch(() => {})
    },
    [durationMs]
  )

  return { copied, copy }
}
