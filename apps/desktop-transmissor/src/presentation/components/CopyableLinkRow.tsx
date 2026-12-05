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
      className={`rounded-2xl flex items-center justify-between gap-2 w-full text-left ${
        isPrimary ? 'p-2.5' : 'px-3 py-2'
      }`}
      style={{
        background: isPrimary ? 'var(--vs-surface-container)' : 'rgba(32, 32, 37, 0.65)',
        border: isPrimary
          ? '1px solid rgba(168, 199, 250, 0.3)'
          : '1px solid rgba(255, 255, 255, 0.08)',
      }}
    >
      <div className="min-w-0 flex-1">
        <span
          className="block text-[10px] font-medium"
          style={{ color: 'var(--vs-text-secondary)' }}
        >
          {label}
        </span>
        <span
          className={`block font-mono truncate ${
            isPrimary ? 'text-xs font-semibold' : 'text-[11px] text-[#e3e3e3]/85'
          }`}
          style={isPrimary ? { color: 'var(--vs-primary)' } : undefined}
        >
          {value}
        </span>
      </div>

      <button
        type="button"
        onClick={onCopy}
        className={`rounded-full text-[11px] flex items-center gap-1 shrink-0 transition-m3 cursor-pointer active:scale-95 ${
          isPrimary
            ? 'px-2.5 py-1.5 font-semibold hover:brightness-110'
            : 'px-2.5 py-1 font-medium hover:bg-white/10'
        }`}
        style={{
          background: copied
            ? 'rgba(70, 211, 120, 0.16)'
            : isPrimary
              ? 'rgba(168, 199, 250, 0.18)'
              : 'rgba(255, 255, 255, 0.06)',
          color: copied
            ? 'var(--vs-live)'
            : isPrimary
              ? 'var(--vs-primary)'
              : 'var(--vs-text-secondary)',
        }}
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
