import { app } from 'electron'
import fs from 'node:fs'
import path from 'node:path'

const ensureWritableDir = (dir: string): boolean => {
  try {
    fs.mkdirSync(dir, { recursive: true })
    fs.accessSync(dir, fs.constants.R_OK | fs.constants.W_OK)
    return true
  } catch {
    return false
  }
}

export const getCandidateUploadsDirs = (): string[] => {
  const dirs: string[] = []

  try {
    dirs.push(path.join(app.getPath('documents'), 'ViewSync', 'Entregas'))
  } catch {
    // Pasta Documentos pode estar indisponível em ambientes restritos
  }

  try {
    const fallbackDir = path.join(app.getPath('userData'), 'Entregas')
    if (!dirs.includes(fallbackDir)) {
      dirs.push(fallbackDir)
    }
  } catch {
    // Ignora falha ao resolver userData
  }

  return dirs
}

/**
 * Garante e retorna o diretório local de entregas dos alunos,
 * priorizando Documentos/ViewSync/Entregas com fallback para userData/Entregas.
 */
export const resolveWritableUploadsDir = (): string => {
  const candidates = getCandidateUploadsDirs()
  for (const dir of candidates) {
    if (ensureWritableDir(dir)) {
      return dir
    }
  }
  throw new Error('Não foi possível criar o diretório local de entregas dos alunos.')
}
