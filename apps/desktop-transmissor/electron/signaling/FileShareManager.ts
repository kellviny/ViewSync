import fs from 'node:fs'
import path from 'node:path'
import { randomUUID } from 'node:crypto'
import type { SharedFile } from './types'

export type SharedFileEntry = {
  meta: SharedFile
  filePath: string
}

const MIME_BY_EXTENSION: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.json': 'application/json',
  '.xml': 'application/xml',
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript',
  '.mjs': 'application/javascript',
  '.ts': 'text/typescript',
  '.zip': 'application/zip',
  '.rar': 'application/vnd.rar',
  '.7z': 'application/x-7z-compressed',
  '.tar': 'application/x-tar',
  '.gz': 'application/gzip',
  '.doc': 'application/msword',
  '.docx': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.xls': 'application/vnd.ms-excel',
  '.xlsx': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  '.ppt': 'application/vnd.ms-powerpoint',
  '.pptx': 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  '.odt': 'application/vnd.oasis.opendocument.text',
  '.ods': 'application/vnd.oasis.opendocument.spreadsheet',
  '.odp': 'application/vnd.oasis.opendocument.presentation',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.webp': 'image/webp',
  '.svg': 'image/svg+xml',
  '.mp3': 'audio/mpeg',
  '.wav': 'audio/wav',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.py': 'text/x-python',
  '.java': 'text/x-java-source',
  '.c': 'text/x-c',
  '.h': 'text/x-c',
  '.cpp': 'text/x-c++',
  '.hpp': 'text/x-c++',
  '.sql': 'application/sql',
}

const inferMimeType = (filePath: string): string => {
  const ext = path.extname(filePath).toLowerCase()
  return MIME_BY_EXTENSION[ext] ?? 'application/octet-stream'
}

export class FileShareManager {
  private files = new Map<string, SharedFileEntry>()

  public addFile(filePath: string): SharedFile | null {
    if (!filePath || typeof filePath !== 'string') return null

    const resolvedPath = path.resolve(filePath)
    let stats: fs.Stats
    try {
      if (!fs.existsSync(resolvedPath)) return null
      stats = fs.statSync(resolvedPath)
    } catch {
      return null
    }

    if (!stats.isFile()) return null

    // Evita duplicatas quando o mesmo arquivo já foi selecionado na sessão
    for (const entry of this.files.values()) {
      if (entry.filePath === resolvedPath) {
        return { ...entry.meta }
      }
    }

    const meta: SharedFile = {
      id: randomUUID(),
      name: path.basename(resolvedPath),
      size: stats.size,
      mimeType: inferMimeType(resolvedPath),
      addedAt: Date.now(),
      downloadCount: 0,
    }

    this.files.set(meta.id, { meta, filePath: resolvedPath })
    return { ...meta }
  }

  public removeFile(id: string): boolean {
    return this.files.delete(id)
  }

  public listFiles(): SharedFile[] {
    return Array.from(this.files.values()).map((entry) => ({ ...entry.meta }))
  }

  public getFile(id: string): SharedFileEntry | null {
    return this.files.get(id) ?? null
  }

  public incrementDownload(id: string): SharedFile | null {
    const entry = this.files.get(id)
    if (!entry) return null
    entry.meta.downloadCount += 1
    return { ...entry.meta }
  }

  public clear(): void {
    this.files.clear()
  }
}
