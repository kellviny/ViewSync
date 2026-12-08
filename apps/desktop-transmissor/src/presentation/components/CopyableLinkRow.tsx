import { Check, Copy } from 'lucide-react'

interface CopyableLinkRowProps {
  label: string
  value: string
  copied: boolean
  onCopy: () => void
  variant?: 'primary' | 'subtle'
}

/**
 * Linha compacta Material 3 para exibição de endereço/link com botão de cópia e feedback inline.
 */
export const CopyableLinkRow = ({
  label,
  value,
  copied,
  onCopy,
  variant = 'primary',
}: CopyableLinkRowProps) => {
  const isPrimary = variant === 'primary'

  return (
    <div
      className={`rounded-2xl flex items-center justify-between gap-2 w-full text-left bg-m3-container border border-m3-outline-variant/45 ${
        isPrimary ? 'p-2.5' : 'px-3 py-2'
      }`}
    >
      <div className="min-w-0 flex-1">
        <span className="block text-[10px] font-medium text-m3-on-surface-variant">
          {label}
        </span>
        <span
          className={`block font-mono truncate ${
            isPrimary ? 'text-xs font-semibold text-m3-primary' : 'text-[11px] text-m3-on-surface'
          }`}
        >
          {value}
        </span>
      </div>

      <button
        type="button"
        onClick={onCopy}
        className={`rounded-full text-[11px] flex items-center gap-1 shrink-0 m3-state-layer m3-shape-morph cursor-pointer active:scale-95 ${
          copied
            ? 'px-2.5 py-1.5 font-semibold bg-m3-tertiary-container text-m3-on-tertiary-container'
            : isPrimary
              ? 'px-2.5 py-1.5 font-semibold bg-m3-secondary-container text-m3-on-secondary-container'
              : 'px-2.5 py-1 font-medium bg-m3-container-high hover:bg-m3-container-highest text-m3-on-surface'
        }`}
      >
        {copied ? (
          <>
            <Check className="w-3 h-3" />
            <span>Copiado!</span>
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" />
            <span>Copiar</span>
          </>
        )}
      </button>
    </div>
  )
}
