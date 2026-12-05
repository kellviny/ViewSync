import type { StudentUpload, StudentUploadResult } from '../../domain/models/RoomState'

interface UploadStudentFileParams {
  serverOrigin: string
  enrollment: string
  studentName: string
  file: File
  maxUploadSizeMb?: number
}

/**
 * Envia o arquivo binário do participante ao transmissor via POST /api/student-upload.
 */
export const postStudentUpload = async ({
  serverOrigin,
  enrollment,
  studentName,
  file,
  maxUploadSizeMb = 10,
}: UploadStudentFileParams): Promise<StudentUploadResult> => {
  try {
    const origin = serverOrigin.replace(/\/$/, '')
    const response = await fetch(`${origin}/api/student-upload`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/octet-stream',
        'x-enrollment': enrollment.trim() || 'VIS-ANON',
        'x-student-name': encodeURIComponent(studentName.trim() || 'Participante'),
        'x-file-name': encodeURIComponent(file.name),
      },
      body: file,
    })

    let data: {
      ok?: boolean
      success?: boolean
      error?: string
      upload?: StudentUpload
    } | null = null

    try {
      data = (await response.json()) as {
        ok?: boolean
        success?: boolean
        error?: string
        upload?: StudentUpload
      }
    } catch {
      data = null
    }

    if (!response.ok || data?.ok === false || data?.success === false) {
      return {
        ok: false,
        error:
          data?.error ||
          (response.status === 413
            ? `Arquivo excede o limite de ${maxUploadSizeMb} MB.`
            : response.status === 403
              ? 'Envio de arquivos desativado ou não autorizado.'
              : response.status === 400 || response.status === 415
                ? 'Arquivo inválido ou extensão bloqueada por segurança.'
                : `Não foi possível enviar o arquivo (erro ${response.status}).`),
      }
    }

    return {
      ok: true,
      upload: data?.upload,
    }
  } catch {
    return {
      ok: false,
      error: 'Falha de conexão com o anfitrião ao enviar o arquivo.',
    }
  }
}
