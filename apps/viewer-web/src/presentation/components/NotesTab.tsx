'use client'

import { useState } from 'react'
import { Check, Download, FileText, Pin, Trash2 } from 'lucide-react'
import type { ChatMessage } from '../../domain/models/RoomState'

const NOTES_STORAGE_KEY = 'vs_viewer_notes'
const PINS_STORAGE_KEY = 'vs_viewer_pins'

interface NotesTabProps {
  savedPins?: ChatMessage[]
  viewerName?: string
  onClearPins?: () => void
}

const loadStoredNotes = (): string => {
  if (typeof window === 'undefined') return ''
  try {
    return localStorage.getItem(NOTES_STORAGE_KEY) ?? ''
  } catch {
    return ''
  }
}

const loadFallbackPins = (): ChatMessage[] => {
  if (typeof window === 'undefined') return []
  try {
    const raw = localStorage.getItem(PINS_STORAGE_KEY)
    if (!raw) return []
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? (parsed as ChatMessage[]) : []
  } catch {
    return []
  }
}

const formatPinTime = (ts: number): string => {
  const date = new Date(ts)
  return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
}

export const NotesTab = ({
  savedPins,
  viewerName,
  onClearPins,
}: NotesTabProps) => {
  const [notes, setNotes] = useState<string>(() => loadStoredNotes())
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null)
  const [localPins, setLocalPins] = useState<ChatMessage[]>(() => loadFallbackPins())

  const effectivePins = savedPins ?? localPins

  const handleNotesChange = (value: string) => {
    setNotes(value)
    try {
      localStorage.setItem(NOTES_STORAGE_KEY, value)
      setLastSavedAt(
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      )
    } catch {
      // Ignora erro em modo privado
    }
  }

  const handleClearPins = () => {
    if (onClearPins) {
      onClearPins()
      return
    }
    setLocalPins([])
    try {
      localStorage.setItem(PINS_STORAGE_KEY, JSON.stringify([]))
    } catch {
      // Ignora erro em modo privado
    }
  }

  const triggerExport = (format: 'md' | 'txt') => {
    const now = new Date()
    const pad = (n: number) => String(n).padStart(2, '0')
    const dateSlug = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}`
    const formattedDate = `${pad(now.getDate())}/${pad(now.getMonth() + 1)}/${now.getFullYear()} ${pad(now.getHours())}:${pad(now.getMinutes())}`

    const content =
      format === 'md'
        ? [
            '# Anotações da Sessão — ViewSync',
            '',
            viewerName ? `- **Participante:** ${viewerName}` : null,
            `- **Exportado em:** ${formattedDate}`,
            '',
            '## Avisos Fixados pelo Anfitrião',
            effectivePins.length > 0
              ? effectivePins
                  .map(
                    (pin) =>
                      `- [${formatPinTime(pin.timestamp)}] **${pin.senderName}:** ${pin.text}`
                  )
                  .join('\n')
              : '_Nenhum aviso fixado salvo._',
            '',
            '## Minhas Anotações',
            notes.trim() ? notes : '_Sem anotações pessoais._',
            '',
          ]
            .filter((line) => line !== null)
            .join('\n')
        : [
            'ANOTAÇÕES DA SESSÃO - VIEWSYNC',
            '==============================',
            viewerName ? `Participante: ${viewerName}` : null,
            `Exportado em: ${formattedDate}`,
            '',
            'AVISOS FIXADOS PELO ANFITRIÃO:',
            effectivePins.length > 0
              ? effectivePins
                  .map(
                    (pin) =>
                      `- [${formatPinTime(pin.timestamp)}] ${pin.senderName}: ${pin.text}`
                  )
                  .join('\n')
              : 'Nenhum aviso fixado salvo.',
            '',
            'MINHAS ANOTAÇÕES:',
            notes.trim() ? notes : 'Sem anotações pessoais.',
            '',
          ]
            .filter((line) => line !== null)
            .join('\n')

    const mimeType =
      format === 'md' ? 'text/markdown;charset=utf-8' : 'text/plain;charset=utf-8'
    const blob = new Blob([content], { type: mimeType })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `viewsync-anotacoes-${dateSlug}.${format}`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }

  const hasContentToExport = notes.trim().length > 0 || effectivePins.length > 0

  return (
    <div className="flex flex-col h-full overflow-hidden select-none">
      {/* Avisos Fixados Salvos Automaticamente da Sessão */}
      <div className="px-4 pt-3 pb-3 border-b border-m3-outline-variant/40 shrink-0 space-y-2">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-m3-primary">
            <Pin className="w-3.5 h-3.5" />
            <span>Avisos Fixados da Sessão</span>
            <span className="px-1.5 py-0.5 rounded-full bg-m3-secondary-container text-m3-on-secondary-container text-[10px] tabular-nums">
              {effectivePins.length}
            </span>
          </div>

          {effectivePins.length > 0 && (
            <button
              type="button"
              onClick={handleClearPins}
              title="Limpar avisos salvos"
              className="inline-flex items-center gap-1 text-[10px] text-m3-on-surface-variant hover:text-m3-error transition-colors cursor-pointer"
            >
              <Trash2 className="w-3 h-3" />
              <span>Limpar</span>
            </button>
          )}
        </div>

        {effectivePins.length === 0 ? (
          <p className="text-[11px] text-m3-on-surface-variant leading-relaxed">
            Mensagens fixadas pelo anfitrião aparecerão e ficarão salvas aqui automaticamente, mesmo após o término da sessão.
          </p>
        ) : (
          <div className="max-h-32 overflow-y-auto space-y-1.5 pr-0.5">
            {effectivePins.map((pin) => (
              <div
                key={pin.id}
                className="p-2.5 rounded-xl bg-m3-container border border-m3-outline-variant/40 text-xs"
              >
                <div className="flex items-center justify-between gap-2 text-[10px] text-m3-primary font-semibold mb-0.5">
                  <span className="truncate">{pin.senderName}</span>
                  <span className="text-m3-on-surface-variant tabular-nums shrink-0">
                    {formatPinTime(pin.timestamp)}
                  </span>
                </div>
                <p className="text-[11px] text-m3-on-surface break-words selectable leading-snug">
                  {pin.text}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Área de Anotações Auto-Salva */}
      <div className="flex-1 flex flex-col p-4 gap-2 min-h-0">
        <div className="flex items-center justify-between gap-2 text-[11px] text-m3-on-surface-variant">
          <span className="font-medium text-m3-on-surface">Minhas Anotações</span>
          <span className="inline-flex items-center gap-1 text-[10px] text-m3-tertiary">
            <Check className="w-3 h-3" />
            <span>
              {lastSavedAt ? `Salvo às ${lastSavedAt}` : 'Auto-save no navegador'}
            </span>
          </span>
        </div>

        <textarea
          value={notes}
          onChange={(e) => handleNotesChange(e.target.value)}
          placeholder="Escreva aqui seus resumos, dúvidas e pontos importantes da sessão... Tudo fica salvo localmente neste navegador."
          className="flex-1 w-full resize-none rounded-2xl bg-m3-container border border-m3-outline-variant p-3 text-[16px] sm:text-xs text-m3-on-surface placeholder-m3-on-surface-variant focus:border-m3-primary transition-colors outline-none leading-relaxed selectable"
        />
      </div>

      {/* Rodapé com Exportação .MD e .TXT */}
      <div className="p-4 border-t border-m3-outline-variant/40 bg-m3-surface shrink-0 space-y-2">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => triggerExport('md')}
            disabled={!hasContentToExport}
            className="py-2 px-3 rounded-full bg-m3-primary text-m3-on-primary m3-state-layer text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Exportar .MD</span>
          </button>

          <button
            type="button"
            onClick={() => triggerExport('txt')}
            disabled={!hasContentToExport}
            className="py-2 px-3 rounded-full bg-m3-container-high border border-m3-outline-variant/50 text-m3-on-surface m3-state-layer text-xs font-semibold flex items-center justify-center gap-1.5 active:scale-95 transition-transform disabled:opacity-35 disabled:pointer-events-none cursor-pointer"
          >
            <FileText className="w-3.5 h-3.5" />
            <span>Exportar .TXT</span>
          </button>
        </div>

        <p className="text-center text-[10px] text-m3-on-surface-variant">
          Disponível mesmo após encerrar a transmissão
        </p>
      </div>
    </div>
  )
}
