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
      className={`rounded-2xl flex items-center justify-between gap-2 w-full text-left bg-[#202124] border border-white/10 ${
        isPrimary ? 'p-2.5' : 'px-3 py-2'
      }`}
    >
      <div className="min-w-0 flex-1">
        <span className="block text-[10px] font-medium text-[#9aa0a6]">
          {label}
        </span>
        <span
          className={`block font-mono truncate ${
            isPrimary ? 'text-xs font-semibold text-[#a8c7fa]' : 'text-[11px] text-[#e3e3e3]'
          }`}
        >
          {value}
        </span>
      </div>

      <button
        type="button"
        onClick={onCopy}
        className={`rounded-full text-[11px] flex items-center gap-1 shrink-0 transition-m3 cursor-pointer active:scale-95 ${
          copied
            ? 'px-2.5 py-1.5 font-semibold bg-[#28292c] text-[#46d378]'
            : isPrimary
              ? 'px-2.5 py-1.5 font-semibold bg-[#004a77] hover:bg-[#005a91] text-[#c2e7ff]'
              : 'px-2.5 py-1 font-medium bg-[#28292c] hover:bg-[#35363a] text-[#e3e3e3]'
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
