import { useRef, useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  Download,
  File,
  FileArchive,
  FileCode,
  FileText,
  FileUp,
  FolderLock,
  FolderUp,
  HardDriveDownload,
  Loader2,
  X,
} from 'lucide-react'
import type { SharedFile, StudentUploadResult } from '../../domain/models/RoomState'
import { postStudentUpload } from '../../infrastructure/files/studentUploadClient'
import { getServerOrigin } from '../../infrastructure/signaling/serverOrigin'

const BLOCKED_EXTENSIONS = new Set([
  '.exe',
  '.bat',
  '.cmd',
  '.ps1',
  '.vbs',
  '.msi',
  '.scr',
  '.com',
  '.dll',
  '.sh',
  '.jar',
  '.pif',
  '.reg',
  '.hta',
  '.js',
  '.wsf',
])

interface FilesTabProps {
  files: SharedFile[]
  filesEnabled?: boolean
  serverOrigin?: string
  studentUploadsEnabled?: boolean
  maxUploadSizeMb?: number
  viewerName?: string
  viewerEnrollment?: string
  onUploadStudentFile?: (file: File) => Promise<StudentUploadResult>
}

const getFileExtension = (fileName: string): string => {
  const trimmed = fileName.trim()
  const lastDot = trimmed.lastIndexOf('.')
  if (lastDot < 0) return ''
  return trimmed.slice(lastDot).toLowerCase()
}

type UploadFeedback = {
  type: 'success' | 'error'
  message: string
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
  studentUploadsEnabled = false,
  maxUploadSizeMb = 10,
  viewerName = '',
  viewerEnrollment = '',
  onUploadStudentFile,
}: FilesTabProps) => {
  const resolvedOrigin = (serverOrigin ?? getServerOrigin()).replace(/\/$/, '')
  const fileInputRef = useRef<HTMLInputElement | null>(null)
  const [isUploading, setIsUploading] = useState(false)
  const [uploadFeedback, setUploadFeedback] = useState<UploadFeedback | null>(null)

  const submitUpload = async (file: File): Promise<StudentUploadResult> => {
    if (onUploadStudentFile) {
      return onUploadStudentFile(file)
    }

    return postStudentUpload({
      serverOrigin: resolvedOrigin,
      enrollment: viewerEnrollment,
      studentName: viewerName,
      file,
      maxUploadSizeMb,
    })
  }

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file || isUploading) return

    if (file.size <= 0) {
      setUploadFeedback({
        type: 'error',
        message: 'O arquivo selecionado está vazio.',
      })
      return
    }

    const maxBytes = maxUploadSizeMb * 1024 * 1024
    if (file.size > maxBytes) {
      setUploadFeedback({
        type: 'error',
        message: `Arquivo muito grande (${formatFileSize(file.size)}). O máximo permitido é ${maxUploadSizeMb} MB.`,
      })
      return
    }

    const ext = getFileExtension(file.name)
    if (ext && BLOCKED_EXTENSIONS.has(ext)) {
      setUploadFeedback({
        type: 'error',
        message: `Extensão ${ext} bloqueada por segurança. Executáveis e scripts não são permitidos.`,
      })
      return
    }

    setIsUploading(true)
    setUploadFeedback(null)

    const result = await submitUpload(file)
    setIsUploading(false)

    if (result.ok) {
      setUploadFeedback({
        type: 'success',
        message: `Arquivo "${file.name}" (${formatFileSize(file.size)}) enviado ao professor.`,
      })
    } else {
      setUploadFeedback({
        type: 'error',
        message: result.error || 'Não foi possível concluir o envio do arquivo.',
      })
    }
  }

  return (
    <div className="flex flex-col h-full overflow-hidden select-none">
      <div className="flex-1 overflow-y-auto p-4 space-y-4">
        {/* Seção de Entrega de Atividade pelo Aluno */}
        {studentUploadsEnabled && (
          <section
            aria-label="Enviar Atividade ao Professor"
            className="p-3.5 rounded-2xl bg-vs-primary/10 border border-vs-primary/25 space-y-3 shadow-sm animate-fade-in"
          >
            <div className="flex items-start gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-vs-primary/20 border border-vs-primary/30 flex items-center justify-center text-vs-primary shrink-0">
                <FolderUp className="w-4 h-4" />
              </div>
              <div className="min-w-0 flex-1">
                <h4 className="text-xs font-bold text-white tracking-wide">
                  Enviar Atividade ao Professor
                </h4>
                <p className="text-[11px] text-vs-text-secondary mt-0.5">
                  Máx. {maxUploadSizeMb} MB • Executáveis bloqueados
                </p>
              </div>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileChange}
              disabled={isUploading}
              aria-label="Selecionar arquivo para enviar ao professor"
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={isUploading}
              className="w-full py-2.5 px-4 rounded-full bg-vs-primary text-vs-on-primary text-xs font-semibold flex items-center justify-center gap-2 hover:brightness-110 active:scale-[0.98] transition-all shadow-sm cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isUploading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Enviando arquivo...</span>
                </>
              ) : (
                <>
                  <FileUp className="w-3.5 h-3.5" />
                  <span>Selecionar arquivo</span>
                </>
              )}
            </button>

            {uploadFeedback && (
              <div
                role={uploadFeedback.type === 'error' ? 'alert' : 'status'}
                className={`p-2.5 rounded-xl border text-[11px] flex items-start gap-2 animate-fade-in ${
                  uploadFeedback.type === 'success'
                    ? 'bg-vs-live/10 border-vs-live/30 text-vs-live'
                    : 'bg-vs-danger/10 border-vs-danger/30 text-vs-danger'
                }`}
              >
                {uploadFeedback.type === 'success' ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                )}
                <span className="flex-1 leading-relaxed break-words selectable">
                  {uploadFeedback.message}
                </span>
                <button
                  type="button"
                  onClick={() => setUploadFeedback(null)}
                  aria-label="Fechar aviso"
                  className="p-0.5 rounded-full hover:bg-white/10 transition-colors cursor-pointer shrink-0"
                >
                  <X className="w-3 h-3" />
                </button>
              </div>
            )}
          </section>
        )}

        {/* Lista de Arquivos Compartilhados */}
        <div className={studentUploadsEnabled ? 'space-y-2.5' : 'h-full space-y-2.5'}>
          {studentUploadsEnabled && (
            <div className="flex items-center justify-between px-1">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-vs-text-secondary">
                Materiais da Aula
              </span>
              {filesEnabled && files.length > 0 && (
                <span className="text-[11px] text-white/45 tabular-nums">
                  {files.length}
                </span>
              )}
            </div>
          )}

          {!filesEnabled ? (
            studentUploadsEnabled ? (
              <div className="p-4 rounded-2xl bg-vs-surface-container border border-white/5 flex items-center gap-3 text-vs-text-secondary">
                <div className="w-9 h-9 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center shrink-0">
                  <FolderLock className="w-4 h-4 text-white/35" />
                </div>
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-white/80">
                    Materiais para download desativados
                  </p>
                  <p className="text-[11px] text-white/45 mt-0.5 leading-relaxed">
                    O envio de atividades acima continua liberado.
                  </p>
                </div>
              </div>
            ) : (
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
            )
          ) : files.length === 0 ? (
            <div
              className={`${
                studentUploadsEnabled ? 'py-8 px-4' : 'h-full p-6'
              } flex flex-col items-center justify-center text-center text-vs-text-secondary`}
            >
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
      </div>

      {/* Rodapé Informativo */}
      <div className="px-4 py-3 border-t border-white/10 text-center text-[11px] text-white/35 shrink-0">
        Transferência direta na rede local sem internet
      </div>
    </div>
  )
}
