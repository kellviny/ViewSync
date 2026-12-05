import {
  Download,
  File,
  FileArchive,
  FileCode,
  FileText,
  FolderLock,
  HardDriveDownload,
} from 'lucide-react'
import type { SharedFile } from '../../domain/models/RoomState'
import { getServerOrigin } from '../../infrastructure/signaling/serverOrigin'

interface FilesTabProps {
  files: SharedFile[]
  filesEnabled?: boolean
  serverOrigin?: string
}

const formatFileSize = (bytes: number): string => {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.min(Math.floor(Math.log(bytes) / Math.log(k)), sizes.length - 1)
  return `${parseFloat((bytes / Math.pow(k, i)).toFixed(1))} ${sizes[i]}`
}

const getFileIcon = (fileName: string) => {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? ''
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) {
    return <FileArchive className="w-5 h-5 text-[#f9ab00]" />
  }
  if (['js', 'ts', 'jsx', 'tsx', 'rs', 'py', 'c', 'cpp', 'html', 'css', 'json'].includes(ext)) {
    return <FileCode className="w-5 h-5 text-vs-primary" />
  }
  if (['pdf', 'doc', 'docx', 'txt', 'md', 'ppt', 'pptx'].includes(ext)) {
    return <FileText className="w-5 h-5 text-vs-live" />
  }
  return <File className="w-5 h-5 text-vs-text-secondary" />
}

export const FilesTab = ({
  files,
  filesEnabled = true,
  serverOrigin,
}: FilesTabProps) => {
  const resolvedOrigin = (serverOrigin ?? getServerOrigin()).replace(/\/$/, '')

  return (
    <div className="flex flex-col h-full overflow-hidden select-none">
      {/* Lista de Arquivos Compartilhados */}
      <div className="flex-1 overflow-y-auto p-4 space-y-2.5">
        {!filesEnabled ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-vs-text-secondary">
            <div className="w-14 h-14 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
              <FolderLock className="w-7 h-7 text-white/30" />
            </div>
            <p className="text-sm font-semibold text-white/85">
              Compartilhamento desativado
            </p>
            <p className="text-xs text-white/45 mt-1 max-w-[250px] leading-relaxed">
              O professor desativou o compartilhamento de materiais para a turma no momento.
            </p>
          </div>
        ) : files.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6 text-vs-text-secondary">
            <div className="w-14 h-14 rounded-3xl bg-white/5 border border-white/10 flex items-center justify-center mb-3">
              <HardDriveDownload className="w-7 h-7 text-white/30" />
            </div>
            <p className="text-sm font-semibold text-white/85">
              Nenhum arquivo compartilhado
            </p>
            <p className="text-xs text-white/45 mt-1 max-w-[250px] leading-relaxed">
              Os arquivos enviados pelo professor ficam disponíveis aqui para download direto pela rede local.
            </p>
          </div>
        ) : (
          files.map((file) => (
            <div
              key={file.id}
              className="p-3 rounded-2xl bg-vs-surface-container border border-white/5 hover:border-white/15 flex items-center justify-between gap-3 transition-colors group shadow-sm animate-fade-in"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="w-10 h-10 rounded-xl bg-white/5 flex items-center justify-center shrink-0">
                  {getFileIcon(file.name)}
                </div>
                <div className="min-w-0">
                  <h4 className="text-xs font-semibold text-white truncate group-hover:text-vs-primary transition-colors">
                    {file.name}
                  </h4>
                  <div className="flex items-center gap-1.5 text-[10px] text-vs-text-secondary mt-0.5 tabular-nums">
                    <span>{formatFileSize(file.size)}</span>
                    <span>•</span>
                    <span>Rede Local Direta</span>
                  </div>
                </div>
              </div>

              <a
                href={`${resolvedOrigin}/api/files/${encodeURIComponent(file.id)}`}
                download={file.name}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-vs-primary/15 hover:bg-vs-primary text-vs-primary hover:text-vs-on-primary text-[11px] font-semibold transition-colors shadow-sm shrink-0"
                title={`Baixar ${file.name}`}
              >
                <Download className="w-3.5 h-3.5" />
                <span>Baixar</span>
              </a>
            </div>
          ))
        )}
      </div>

      {/* Rodapé Informativo */}
      <div className="px-4 py-3 border-t border-white/10 text-center text-[11px] text-white/35 shrink-0">
        Transferência direta na rede local sem internet
      </div>
    </div>
  )
}
