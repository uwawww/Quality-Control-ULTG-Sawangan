import type { FileInfo, Job, Role, WorkerAccount } from './data'

/**
 * Klien API ke backend PHP (backend/public/*.php).
 * Saat development, Vite meneruskan /api/* ke server PHP (lihat vite.config.ts).
 */
const BASE = '/api'
const SERVER_DOWN =
  'Server database PHP tidak dapat dihubungi. Jalankan server PHP terlebih dahulu (npm run api).'

interface ApiBase {
  ok: boolean
  message?: string
  field?: 'name' | 'user' | 'nip' | 'pass'
}

async function request<T extends ApiBase>(
  path: string,
  options: { method?: 'GET' | 'POST'; body?: unknown; token?: string } = {},
): Promise<T> {
  try {
    const headers: Record<string, string> = { 'Content-Type': 'application/json' }
    if (options.token) headers['X-Auth-Token'] = options.token
    const res = await fetch(BASE + path, {
      method: options.method ?? 'GET',
      headers,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
    })
    const text = await res.text()
    try {
      return JSON.parse(text) as T
    } catch {
      return { ok: false, message: SERVER_DOWN } as T
    }
  } catch {
    return { ok: false, message: SERVER_DOWN } as T
  }
}

export interface WorkerLoginRow {
  id: number
  nip: string
  nama: string
  status: 'berhasil' | 'gagal'
  keterangan: string
  waktu: string // ISO UTC
}

export interface AdminLoginRow {
  id: number
  username: string
  status: 'berhasil' | 'gagal'
  keterangan: string
  waktu: string // ISO UTC
}

export const apiUnifiedLogin = (identifier: string, secret: string) =>
  request<ApiBase & { role?: Role; worker?: WorkerAccount; token?: string; nama?: string }>(
    '/auth.php?action=login',
    {
      method: 'POST',
      body: { identifier, secret },
    },
  )

export const apiRegisterWorker = (nip: string, nama: string) =>
  request<ApiBase & { worker?: WorkerAccount }>('/pelaksana.php?action=register', {
    method: 'POST',
    body: { nip, nama },
  })

export const apiWorkerLogin = (nip: string, nama: string) =>
  request<ApiBase & { worker?: WorkerAccount }>('/pelaksana.php?action=login', {
    method: 'POST',
    body: { nip, nama },
  })

export const apiAdminLogin = (username: string, password: string) =>
  request<ApiBase & { token?: string; nama?: string }>('/pengawas.php?action=login', {
    method: 'POST',
    body: { username, password },
  })

export const apiAdminLogout = (token: string) =>
  request<ApiBase>('/pengawas.php?action=logout', { method: 'POST', token })

export const apiListWorkers = (token: string) =>
  request<ApiBase & { workers?: WorkerAccount[] }>('/pelaksana.php?action=list', { token })

export const apiWorkerHistory = (token: string) =>
  request<ApiBase & { rows?: WorkerLoginRow[] }>('/pelaksana.php?action=history', { token })

export const apiAdminHistory = (token: string) =>
  request<ApiBase & { rows?: AdminLoginRow[] }>('/pengawas.php?action=history', { token })

export const apiListJobs = () =>
  request<ApiBase & { initialized?: boolean; jobs?: Job[] }>('/pekerjaan.php?action=list')

export const apiSeedJobs = (jobs: Job[]) =>
  request<ApiBase & { seeded?: boolean }>('/pekerjaan.php?action=seed', {
    method: 'POST',
    body: { jobs },
  })

export const apiCreateJob = (job: Job, token: string) =>
  request<ApiBase & { job?: Job }>('/pekerjaan.php?action=create', {
    method: 'POST',
    body: { job },
    token,
  })

export const apiSaveJob = (job: Job) =>
  request<ApiBase & { job?: Job }>('/pekerjaan.php?action=save', {
    method: 'POST',
    body: { job },
  })

export const apiBulkSaveJobs = (jobs: Job[], token: string) =>
  request<ApiBase>('/pekerjaan.php?action=bulk', {
    method: 'POST',
    body: { jobs },
    token,
  })

export const apiDeleteJobs = (ids: string[], token: string) =>
  request<ApiBase & { deleted?: number }>('/pekerjaan.php?action=delete', {
    method: 'POST',
    body: { ids },
    token,
  })

/** Unggah file asli 100% utuh (maks. 5 MB) dan simpan terkompresi lossless di server PHP */
export async function apiUploadFile(
  file: File,
): Promise<ApiBase & { file?: FileInfo }> {
  try {
    const fd = new FormData()
    fd.append('file', file, file.name)
    const res = await fetch(BASE + '/berkas.php?action=upload', {
      method: 'POST',
      body: fd,
    })
    const text = await res.text()
    try {
      return JSON.parse(text) as ApiBase & { file?: FileInfo }
    } catch {
      return { ok: false, message: SERVER_DOWN }
    }
  } catch {
    return { ok: false, message: SERVER_DOWN }
  }
}

/** Unduh seluruh berkas 1 pekerjaan dalam 1 arsip ZIP lossless (khusus Pengawas) */
export async function apiDownloadJobZip(
  jobId: string,
  token: string,
  fallbackName: string,
): Promise<{ ok: boolean; message?: string }> {
  try {
    const res = await fetch(
      BASE + '/berkas.php?action=zip_job&job_id=' + encodeURIComponent(jobId),
      {
        method: 'GET',
        headers: token ? { 'X-Auth-Token': token } : {},
      },
    )
    if (!res.ok) {
      const text = await res.text()
      try {
        const parsed = JSON.parse(text) as ApiBase
        return { ok: false, message: parsed.message ?? 'Gagal mengunduh arsip berkas.' }
      } catch {
        return { ok: false, message: SERVER_DOWN }
      }
    }
    const blob = await res.blob()
    const disp = res.headers.get('Content-Disposition') ?? ''
    const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(disp)
    const asciiMatch = /filename="([^"]+)"/i.exec(disp)
    const filename = utf8Match
      ? decodeURIComponent(utf8Match[1])
      : asciiMatch
        ? asciiMatch[1]
        : fallbackName
    const blobUrl = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = blobUrl
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(blobUrl), 5000)
    return { ok: true }
  } catch {
    return { ok: false, message: SERVER_DOWN }
  }
}
