export type Role = 'pekerja' | 'admin'
export type Status = 'Belum Lengkap' | 'Sedang Diisi' | 'Menunggu Verifikasi' | 'Terverifikasi'

export interface WorkerAccount {
  nip: string
  name: string
  unit: string
  createdAt: string
}

export function initialsOf(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  if (parts.length === 0) return 'PL'
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

export const SEED_WORKERS: WorkerAccount[] = [
  {
    nip: '9021345ZY',
    name: 'Joshua',
    unit: 'ULTG Sawangan',
    createdAt: '2026-01-01',
  },
]

export const WORK_TYPES = [
  'Pelaksanaan Pemeliharaan',
  'Proses Penormalan',
  'Pasca Penormalan',
  'Pemeliharaan Bay Line (Penghantar)',
  'Pemeliharaan Bay Trafo',
  'Pemeliharaan Peralatan GI (PMT / PMS)',
]

export interface SelectedActivity {
  id: number
  nama: string
  subItem: string | null
  seksi: string
}

export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024 // 5 MB

export interface FileInfo {
  id?: string
  name: string
  size: number
  compressedSize?: number
  mime?: string
  sha256?: string
  url: string
  downloadUrl?: string
  zipUrl?: string
}

export interface DocItem {
  id?: string
  name: string
  number?: string
  file: FileInfo | null
  ts?: string | null
}

export interface PhotoEntry {
  file: FileInfo | null
  ts: string | null
  value: string
  unit: string
}

export interface PhotoDocItem {
  id: string
  activityNo?: number
  seksi?: string
  title: string
  subItem?: string | null
  file: FileInfo | null
  ts: string | null
  value: string
  unit: string
}

export interface Job {
  id: string
  owner: 'me' | 'other'
  assignedNips?: string[]
  workType?: string
  subItems?: string[]
  selectedActivity?: SelectedActivity | null
  date: string
  time: string
  createdAt: string
  submittedAt?: string
  checklist: boolean[]
  checkedAt?: string
  title: string
  unit: string
  pp: string
  pk3: string
  pm: string
  extraSupervisors?: string[]
  team: string[]
  docs: DocItem[]
  photos: Record<string, PhotoEntry>
  photoItems?: PhotoDocItem[]
  status: Status
  adminChecked?: boolean
  docChecks?: Record<string, boolean>
  photoChecks?: Record<string, boolean>
}

export interface PhotoDef {
  no: number
  title: string
  unit: string
  subItems?: string[]
  group: 0 | 1 | 2
}

export const CHECKLIST_ITEMS = [
  'Dokumen pekerjaan lengkap dan sesuai dengan pekerjaan di lapangan',
  'Foto dokumentasi sesuai urutan dan keterangan pekerjaan',
  'Nilai parameter ukur wajar dan sesuai standar',
  'Waktu pengunggahan foto sesuai jadwal pelaksanaan pekerjaan',
  'Penerapan K3 (APD, rambu, grounding, LOTO) terlihat sesuai prosedur',
  'Data tim pelaksana dan pengawas sesuai penugasan',
]

export function localTzLabel(d = new Date()): string {
  const offset = d.getTimezoneOffset()
  if (offset === -420) return 'WIB'
  if (offset === -480) return 'WITA'
  if (offset === -540) return 'WIT'
  const parts = new Intl.DateTimeFormat('id-ID', { timeZoneName: 'short' }).formatToParts(d)
  return parts.find((p) => p.type === 'timeZoneName')?.value ?? 'Lokal'
}

export const localTime = (d = new Date()): string =>
  d.toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', hour12: false }).replace('.', ':')

export const localNow = (): string => localTime(new Date())
export const localToday = (d = new Date()): string => d.toLocaleDateString('en-CA')

export const DOC_NAMES = [
  'JSA',
  'WP (Work Permit)',
  'DP3',
  'SOP Manuver UP2B',
  'Surat Perintah Kerja',
  'Checklist K3',
  'Berita Acara Pembebasan',
  'Berita Acara Penormalan',
  'Hasil Pengukuran/Pengujian',
  'Lampiran Pendukung Lainnya',
]

export const GROUPS = ['Pelaksanaan Pemeliharaan', 'Proses Penormalan', 'Pasca Penormalan']

const t1: [string, string, string[]?][] = [
  ['Pengecekan dokumen DP3, JSA, dan WP', ''],
  ['Pemantauan hotspot sebelum manuver', '°C'],
  ['Manuver menggunakan SOP berbasis foto', ''],
  ['Pengecekan parameter arus dan tegangan setelah pembebasan', 'kV'],
  ['Mengubah switch control pada PMT dan PMS menjadi OFF', '', ['PMT', 'PMS Bus A', 'PMS Bus B']],
  ['Mematikan suplai catu daya AC-DC', 'V', ['PMS Bus A', 'PMS Bus B']],
  ['Pemasangan lock elektrik dan mekanik PMS (internal dan eksternal)', '', ['PMS Bus A', 'PMS Bus B']],
  ['Pengecekan sisa tegangan menggunakan voltage detector', 'kV'],
  ['Pemasangan grounding', ''],
  ['Pemasangan LOTO', ''],
  ['Pemasangan rambu-rambu', ''],
  ['Pengecekan status AR', ''],
  ['Memposisikan selector Buspro ke OFF', ''],
  ['Safety briefing sebelum pemeliharaan', ''],
  ['Kegiatan pemeliharaan (penggunaan checklist)', ''],
  ['Safety briefing pasca istirahat', ''],
  ['Pencatatan nilai tegangan induksi (khusus Bay Line)', 'V'],
  ['QC Safety Advisor', ''],
]

const t2: [string, string, string[]?][] = [
  ['Pelepasan rambu-rambu', ''],
  ['Pelepasan LOTO', ''],
  ['Pelepasan grounding (3 buah)', ''],
  ['Pelepasan lock elektrik dan mekanik PMS (internal dan eksternal)', '', ['PMS Bus A', 'PMS Bus B', 'PMS Line']],
  ['Mengaktifkan kembali suplai catu daya AC-DC pada PMS', 'V', ['PMS Bus A', 'PMS Bus B', 'PMS Line']],
  ['Mengubah switch control pada PMT dan PMS menjadi REMOTE', '', ['PMT', 'PMS Bus A', 'PMS Bus B', 'PMS Line']],
]

const t3: [string, string, string[]?][] = [
  ['Pengecekan parameter arus dan tegangan setelah pemberian tegangan', 'kV'],
  ['Memposisikan Selector AR ON', ''],
  ['Memposisikan Selector SPAR/TPAR/STPAR', ''],
  ['Memposisikan Selector Syncro ON', ''],
  ['Memposisikan Selector Buspro ON', ''],
]

export const PHOTO_DEFS: PhotoDef[] = [
  ...t1.map((p, i) => ({ no: i + 1, title: p[0], unit: p[1], subItems: p[2], group: 0 as const })),
  ...t2.map((p, i) => ({ no: i + 19, title: p[0], unit: p[1], subItems: p[2], group: 1 as const })),
  ...t3.map((p, i) => ({ no: i + 25, title: p[0], unit: p[1], subItems: p[2], group: 2 as const })),
]

/** Ambil daftar dokumen aktif (abaikan template kosong lama yang seluruhnya belum punya file) */
export function getJobDocs(job: Job): DocItem[] {
  if (!Array.isArray(job.docs) || job.docs.length === 0) return []
  const isLegacyBlankTemplate =
    job.docs.length === DOC_NAMES.length &&
    job.docs.every((d, i) => !d.file && d.name === DOC_NAMES[i])
  if (isLegacyBlankTemplate) return []
  return job.docs
}

/** Ambil daftar dokumentasi foto (kompatibel dengan data lama berbasis record photos) */
export function getJobPhotoItems(job: Job): PhotoDocItem[] {
  if (Array.isArray(job.photoItems)) return job.photoItems
  const legacy: PhotoDocItem[] = []
  PHOTO_DEFS.forEach((def) => {
    const main = job.photos?.[def.no]
    if (main?.file) {
      legacy.push({
        id: `legacy-${def.no}`,
        activityNo: def.no,
        seksi: GROUPS[def.group],
        title: def.title,
        subItem: null,
        file: main.file,
        ts: main.ts,
        value: main.value,
        unit: main.unit || def.unit,
      })
    }
    def.subItems?.forEach((subName) => {
      const sub = job.photos?.[`${def.no}-${subName}`]
      if (sub?.file) {
        legacy.push({
          id: `legacy-${def.no}-${subName}`,
          activityNo: def.no,
          seksi: GROUPS[def.group],
          title: def.title,
          subItem: subName,
          file: sub.file,
          ts: sub.ts,
          value: sub.value,
          unit: sub.unit || def.unit,
        })
      }
    })
  })
  return legacy
}

export function isJobVisibleToWorker(job: Job, worker: WorkerAccount): boolean {
  if (job.assignedNips && job.assignedNips.length > 0) {
    if (job.assignedNips.some((nip) => nip.toUpperCase() === worker.nip.toUpperCase())) {
      return true
    }
  } else if (job.owner === 'me') {
    return true
  }
  if (
    job.team?.some(
      (member) => member.trim().toLowerCase() === worker.name.trim().toLowerCase(),
    )
  ) {
    return true
  }
  return false
}

export function thumb(label: string, hue = 200): string {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='400' height='300'><defs><linearGradient id='g' x1='0' y1='0' x2='1' y2='1'><stop offset='0' stop-color='hsl(${hue},55%,42%)'/><stop offset='1' stop-color='hsl(${hue + 30},60%,28%)'/></linearGradient></defs><rect width='400' height='300' fill='url(#g)'/><g stroke='rgba(255,255,255,.25)' stroke-width='6' fill='none'><path d='M60 240V120l70-50 70 50v120M200 240V150h140v90'/></g><text x='200' y='150' fill='white' font-family='sans-serif' font-size='44' font-weight='700' text-anchor='middle' opacity='.9'>${label}</text></svg>`
  return 'data:image/svg+xml;utf8,' + encodeURIComponent(svg)
}

export function fmtTs(d = new Date()): string {
  return (
    d.toLocaleDateString('id-ID', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) +
    ', pukul ' +
    localTime(d) +
    ' ' +
    localTzLabel(d)
  )
}

export function fmtSize(b: number): string {
  return b > 1048576 ? (b / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'
}

export function dayName(date: string): string {
  if (!date) return ''
  return new Date(date + 'T00:00:00').toLocaleDateString('id-ID', { weekday: 'long' })
}

export function fmtDate(date: string): string {
  if (!date) return '-'
  return new Date(date + 'T00:00:00').toLocaleDateString('id-ID', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function shortDate(date: string): string {
  return fmtDate(date)
}

export function fmtDateTime(date: string, time?: string): string {
  return fmtDate(date) + (time ? `, pukul ${time} ${localTzLabel()}` : '')
}

export const emptyDocs = (): DocItem[] => []

export function counts(job: Job) {
  const docsList = getJobDocs(job)
  const photoList = getJobPhotoItems(job)
  const d = docsList.filter((x) => !!x.file).length
  const p = photoList.filter((x) => !!x.file).length
  const done = d + p
  const total = docsList.length + photoList.length
  const pct =
    job.status === 'Terverifikasi'
      ? 100
      : total === 0
        ? 0
        : Math.round((done / total) * 100)
  return { docs: d, docsTotal: docsList.length, photos: p, photosTotal: photoList.length, done, total, pct }
}

export function draftStatus(job: Job): Status {
  const { done } = counts(job)
  return done === 0 ? 'Belum Lengkap' : 'Sedang Diisi'
}

export const SEED_JOBS = (): Job[] => {
  const today = localToday()
  const nowTime = '08:00'
  const created = fmtTs()
  return PHOTO_DEFS.map((def) => ({
    id: String(def.no).padStart(2, '0'),
    owner: 'me',
    workType: GROUPS[def.group],
    subItems: def.subItems,
    date: today,
    time: nowTime,
    createdAt: created,
    title: def.title,
    checklist: CHECKLIST_ITEMS.map(() => false),
    unit: 'ULTG Sawangan',
    pp: '-',
    pk3: '-',
    pm: '-',
    team: ['Tim Pelaksana ULTG Sawangan'],
    docs: [],
    photos: {},
    photoItems: [],
    status: 'Belum Lengkap',
    adminChecked: false,
    docChecks: {},
    photoChecks: {},
  }))
}
