import { useState } from 'react'
import {
  ArrowLeft,
  Printer,
  BadgeCheck,
  CheckCircle2,
  XCircle,
  Clock,
  ImageOff,
  ShieldCheck,
  Users,
  FileText,
  Camera,
  Plus,
  Download,
  FileArchive,
} from 'lucide-react'
import LiveClock from '../components/Clock'
import PlnEnergyBackdrop from '../components/PlnEnergyBackdrop'
import { AddDocModal, AddPhotoModal } from '../components/DocPhotoModals'
import { Badge, Button, Card, EmptyState, PlnLogo, ProgressBar } from '../components/ui'
import {
  CHECKLIST_ITEMS,
  fmtTs,
  fmtSize,
  counts,
  fmtDate,
  localTzLabel,
  getJobDocs,
  getJobPhotoItems,
  type FileInfo,
  type Job,
  type PhotoDocItem,
} from '../data'
import { apiDownloadJobZip } from '../api'

function getFileDownloadHref(file: FileInfo): string | null {
  if (file.downloadUrl) return file.downloadUrl
  if (file.id) return `/api/berkas.php?action=download&id=${encodeURIComponent(file.id)}`
  if (file.url) return file.url
  return null
}

function getFileZipHref(file: FileInfo): string | null {
  if (file.zipUrl) return file.zipUrl
  if (file.id) return `/api/berkas.php?action=download_zip&id=${encodeURIComponent(file.id)}`
  return null
}

export default function Report({
  job,
  token,
  onBack,
  onVerify,
  onChange,
}: {
  job: Job
  token: string
  onBack: () => void
  onVerify: () => void
  onChange: (j: Job) => void
}) {
  const [docModal, setDocModal] = useState(false)
  const [photoModal, setPhotoModal] = useState(false)
  const [zipLoading, setZipLoading] = useState(false)
  const [downloadErr, setDownloadErr] = useState('')
  const docsList = getJobDocs(job)
  const photoList = getJobPhotoItems(job)
  const c = counts(job)
  const verified = job.status === 'Terverifikasi'

  const handleDownloadAllZip = async () => {
    setDownloadErr('')
    setZipLoading(true)
    const res = await apiDownloadJobZip(job.id, token, `QC_${job.id}.zip`)
    setZipLoading(false)
    if (!res.ok) {
      setDownloadErr(res.message ?? 'Gagal mengunduh arsip ZIP.')
    }
  }
  const checkedPoints = job.checklist.filter(Boolean).length
  const allPointsChecked = checkedPoints === CHECKLIST_ITEMS.length
  const docChecks = job.docChecks ?? {}
  const photoChecks = job.photoChecks ?? {}

  const docKey = (idx: number) => docsList[idx]?.id ?? String(idx)
  const docsCheckedCount = docsList.filter((_, i) => !!docChecks[docKey(i)]).length
  const photosCheckedCount = photoList.filter((p) => !!photoChecks[p.id]).length
  const allDocsChecked = docsList.length > 0 && docsCheckedCount === docsList.length
  const allPhotosChecked = photoList.length > 0 && photosCheckedCount === photoList.length

  const toggle = (i: number) =>
    onChange({
      ...job,
      checklist: job.checklist.map((v, k) => (k === i ? !v : v)),
      checkedAt: fmtTs(),
    })

  const toggleAllChecklist = () =>
    onChange({
      ...job,
      checklist: CHECKLIST_ITEMS.map(() => !allPointsChecked),
      checkedAt: fmtTs(),
    })

  const toggleDocCheck = (key: string) =>
    onChange({
      ...job,
      docChecks: { ...docChecks, [key]: !docChecks[key] },
      checkedAt: fmtTs(),
    })

  const toggleAllDocs = () => {
    const next: Record<string, boolean> = {}
    docsList.forEach((_, i) => {
      next[docKey(i)] = !allDocsChecked
    })
    onChange({ ...job, docChecks: next, checkedAt: fmtTs() })
  }

  const togglePhotoCheck = (id: string) =>
    onChange({
      ...job,
      photoChecks: { ...photoChecks, [id]: !photoChecks[id] },
      checkedAt: fmtTs(),
    })

  const toggleAllPhotos = () => {
    const next: Record<string, boolean> = {}
    photoList.forEach((p) => {
      next[p.id] = !allPhotosChecked
    })
    onChange({ ...job, photoChecks: next, checkedAt: fmtTs() })
  }

  const meta = (l: string, v: string, mono = false) => (
    <div className="rounded-xl border border-slate-200/80 bg-slate-50/70 p-3">
      <p className="text-[10px] font-extrabold uppercase tracking-wider text-slate-400">{l}</p>
      <p className={`mt-1 text-sm font-bold text-pln-navy ${mono ? 'font-mono' : ''}`}>{v}</p>
    </div>
  )

  return (
    <div className="min-h-screen pb-14">
      {/* Sticky Dark PLN Print / Navigation Header */}
      <div className="pln-login-canvas no-print sticky top-0 z-30 overflow-hidden text-white shadow-[0_8px_28px_rgba(2,12,24,0.34)]">
        <PlnEnergyBackdrop variant="navbar" />
        <div className="relative z-10 mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-2 px-4 py-3 sm:px-6">
          <Button variant="dark-ghost" size="sm" onClick={onBack} className="!min-h-10">
            <ArrowLeft className="size-4" />
            Kembali ke Daftar
          </Button>
          <div className="flex flex-wrap items-center gap-2.5">
            <LiveClock tone="dark" className="hidden sm:flex" />
            {c.done > 0 && (
              <Button
                variant="dark-ghost"
                size="sm"
                loading={zipLoading}
                onClick={() => void handleDownloadAllZip()}
                className="!min-h-10"
              >
                <FileArchive className="size-4 text-pln-yellow" />
                Unduh Semua (.zip)
              </Button>
            )}
            <Button variant="accent" size="sm" onClick={() => window.print()} className="!min-h-10">
              <Printer className="size-4" />
              Cetak / Simpan PDF
            </Button>
          </div>
        </div>
      </div>

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6">
        {downloadErr && (
          <div className="no-print flex items-center justify-between gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-pln-red">
            <span>{downloadErr}</span>
            <button
              type="button"
              onClick={() => setDownloadErr('')}
              className="rounded-lg px-2 py-1 text-rose-700 hover:bg-rose-100"
            >
              Tutup
            </button>
          </div>
        )}
        {/* Official PLN Letterhead / Kop Laporan */}
        <Card className="print-block overflow-hidden !p-6">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
            <div className="flex items-center gap-4">
              <PlnLogo size={52} />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="rounded bg-pln-navy px-2 py-0.5 font-mono text-[11px] font-bold text-pln-yellow">
                    #{job.id}
                  </span>
                  <span className="text-xs font-extrabold uppercase tracking-wider text-pln">
                    PT PLN (Persero) · UIT JBB
                  </span>
                </div>
                <h1 className="mt-1 text-xl font-extrabold tracking-tight text-pln-navy sm:text-2xl">
                  Laporan QC Internal Pekerjaan
                </h1>
                <p className="text-xs font-medium text-slate-500">
                  Monitoring Quality Control · ULTG Sawangan Tahun 2026
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-4 rounded-2xl border border-slate-200/80 bg-slate-50/80 px-4 py-3">
              <div className="w-44">
                <p className="mb-1 text-[10px] font-extrabold uppercase tracking-wider text-slate-400">
                  Kelengkapan Berkas
                </p>
                <ProgressBar value={c.pct} />
                <p className="mt-1 font-mono text-[11px] text-slate-500">
                  {c.docs} dokumen · {c.photos} foto
                </p>
              </div>
              <Badge status={job.status} />
            </div>
          </div>
        </Card>

        {/* Section 01: Job Info */}
        <Card className="print-block">
          <div className="mb-4 flex items-center gap-2.5 border-b border-slate-100 pb-3">
            <span className="grid size-8 place-items-center rounded-lg bg-pln-navy font-mono text-xs font-extrabold text-pln-yellow">
              01
            </span>
            <h2 className="text-base font-extrabold text-pln-navy sm:text-lg">
              Keterangan Jenis Pekerjaan
            </h2>
          </div>

          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {meta('Hari / Tanggal', fmtDate(job.date))}
            {meta('Waktu Pengisian', `Pukul ${job.time} ${localTzLabel()}`, true)}
            {meta('Unit Pelaksana', job.unit)}
            {job.workType && meta('Tipe Pengerjaan', job.workType)}
            <div className={job.workType ? 'sm:col-span-2 lg:col-span-2' : 'sm:col-span-2 lg:col-span-3'}>
              {meta('Judul Pekerjaan', job.title)}
            </div>
            {meta('PP (Pengawas Pekerjaan)', job.pp)}
            {meta('PK3 (Pengawas K3)', job.pk3)}
            {meta('PM (Pengawas Manuver)', job.pm)}
            {job.extraSupervisors &&
              job.extraSupervisors.length > 0 &&
              meta('Pengawas Tambahan', job.extraSupervisors.join(', '))}
            {meta('Waktu Dibuat', job.createdAt)}
            {job.submittedAt && meta('Dikirim ke Admin', job.submittedAt)}
          </div>

          <div className="mt-5 rounded-xl border border-slate-200/80 bg-slate-50/70 p-4">
            <p className="flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-pln-dark">
              <Users className="size-4 text-pln" /> Tim Pelaksana ({job.team.length} Personel)
            </p>
            <ol className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
              {job.team.map((t, i) => (
                <li
                  key={i}
                  className="flex items-center gap-2.5 rounded-lg bg-white px-3 py-2 text-sm font-bold text-pln-navy ring-1 ring-slate-200/80"
                >
                  <span className="grid size-6 shrink-0 place-items-center rounded bg-cyan-50 font-mono text-[11px] font-bold text-pln-dark">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <span>{t}</span>
                </li>
              ))}
            </ol>
          </div>
        </Card>

        {/* Section 02: Documents Table (Tanpa Nomor Dokumen, hanya tampilkan yang ditambahkan) */}
        <Card className="print-block !p-0 overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-pln-navy font-mono text-xs font-extrabold text-pln-yellow">
                02
              </span>
              <h2 className="text-base font-extrabold text-pln-navy sm:text-lg">
                Dokumen Pekerjaan
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {docsList.length > 0 && (
                <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                  {docsCheckedCount}/{docsList.length} Dicek
                </span>
              )}
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-pln-navy">
                {c.docs} Terunggah
              </span>
            </div>
          </div>

          {docsList.length === 0 ? (
            <div className="p-5 pb-2">
              <EmptyState
                icon={<FileText className="size-6" />}
                title="Belum ada dokumen diunggah"
                text="Klik Tambah Dokumen untuk menambahkan berkas dokumen pekerjaan ini."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-200 bg-pln-navy/4 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="w-12 px-4 py-3 text-center">
                      <input
                        type="checkbox"
                        checked={allDocsChecked}
                        onChange={toggleAllDocs}
                        aria-label="Centang semua dokumen"
                        className="no-print size-4 cursor-pointer rounded accent-emerald-600"
                      />
                      <span className="hidden print:inline">Cek</span>
                    </th>
                    <th className="px-3 py-3">No</th>
                    <th className="px-3 py-3">Nama Dokumen</th>
                    <th className="px-3 py-3">Nama Berkas</th>
                    <th className="px-3 py-3">Waktu Unggah</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="no-print px-5 py-3 text-right">Unduh</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {docsList.map((d, i) => {
                    const key = docKey(i)
                    const checked = !!docChecks[key]
                    const dlHref = d.file ? getFileDownloadHref(d.file) : null
                    const zipHref = d.file ? getFileZipHref(d.file) : null
                    return (
                      <tr
                        key={key}
                        className={checked ? 'bg-emerald-50/50' : 'odd:bg-white even:bg-slate-50/40'}
                      >
                        <td className="px-4 py-3 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleDocCheck(key)}
                            aria-label={`Centang dokumen ${d.name}`}
                            className="size-4.5 cursor-pointer rounded accent-emerald-600"
                          />
                        </td>
                        <td className="px-3 py-3 font-mono text-xs font-bold text-slate-500">
                          {String(i + 1).padStart(2, '0')}
                        </td>
                        <td className="px-3 py-3 font-bold text-pln-navy">{d.name}</td>
                        <td className="px-3 py-3">
                          <p className="font-mono text-xs text-slate-700">{d.file?.name || '-'}</p>
                          {d.file && (
                            <p className="font-mono text-[11px] text-slate-400">
                              {fmtSize(d.file.size)} · Kualitas asli
                            </p>
                          )}
                        </td>
                        <td className="px-3 py-3 text-xs text-slate-500">
                          {d.file && d.ts ? d.ts : '-'}
                        </td>
                        <td className="px-3 py-3">
                          {d.file ? (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                              <CheckCircle2 className="size-3.5" />
                              Lengkap
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
                              <XCircle className="size-3.5" />
                              Belum
                            </span>
                          )}
                        </td>
                        <td className="no-print px-5 py-3 text-right">
                          {d.file && dlHref ? (
                            <div className="inline-flex items-center gap-1.5">
                              <a
                                href={dlHref}
                                download={d.file.name}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-pln-navy px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-pln-dark"
                              >
                                <Download className="size-3.5 text-pln-yellow" />
                                Unduh
                              </a>
                              {zipHref && (
                                <a
                                  href={zipHref}
                                  download={`${d.file.name}.zip`}
                                  title="Unduh terkompresi ZIP lossless (kualitas asli)"
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs font-bold text-pln-navy transition hover:border-pln hover:bg-cyan-50/50"
                                >
                                  <FileArchive className="size-3.5 text-pln" />
                                  ZIP
                                </a>
                              )}
                            </div>
                          ) : (
                            <span className="text-xs text-slate-400">-</span>
                          )}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}

          <div className="no-print flex justify-center border-t border-slate-100 p-4">
            <Button variant="accent" onClick={() => setDocModal(true)}>
              <Plus className="size-4" />
              Tambah Dokumen
            </Button>
          </div>
        </Card>

        {/* Section 03: Photo Documentation (hanya tampilkan yang ditambahkan) */}
        <Card>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-pln-navy font-mono text-xs font-extrabold text-pln-yellow">
                03
              </span>
              <h2 className="text-base font-extrabold text-pln-navy sm:text-lg">
                Dokumentasi Foto Lapangan
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {photoList.length > 0 && (
                <>
                  <button
                    type="button"
                    onClick={toggleAllPhotos}
                    className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-pln-navy transition hover:border-pln hover:bg-cyan-50/50"
                  >
                    {allPhotosChecked ? 'Batal Centang Semua' : 'Centang Semua Foto'}
                  </button>
                  <span className="rounded-lg bg-emerald-50 px-2.5 py-1 font-mono text-xs font-bold text-emerald-700 ring-1 ring-emerald-200">
                    {photosCheckedCount}/{photoList.length} Dicek
                  </span>
                </>
              )}
              <span className="rounded-lg bg-slate-100 px-2.5 py-1 font-mono text-xs font-bold text-pln-navy">
                {c.photos} Terunggah
              </span>
            </div>
          </div>

          {photoList.length === 0 ? (
            <EmptyState
              icon={<Camera className="size-6" />}
              title="Belum ada dokumentasi foto"
              text="Klik Tambah Dokumentasi untuk menambahkan foto dokumentasi pekerjaan ini."
            />
          ) : (
            <div className="print-grid grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {photoList.map((p, idx) => {
                const checked = !!photoChecks[p.id]
                return (
                  <div
                    key={p.id}
                    className={`print-card flex flex-col overflow-hidden rounded-2xl border bg-white shadow-xs transition ${
                      checked
                        ? 'border-emerald-400 ring-2 ring-emerald-200/80'
                        : 'border-slate-200/90'
                    }`}
                  >
                    <div className="relative">
                      <Pic e={p} />
                      <span className="absolute left-2.5 top-2.5 rounded-md bg-pln-navy/90 px-2 py-0.5 font-mono text-[11px] font-extrabold text-pln-yellow backdrop-blur-xs">
                        #{String(p.activityNo ?? idx + 1).padStart(2, '0')}
                      </span>
                      <label
                        className={`absolute right-2.5 top-2.5 flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-bold shadow-sm backdrop-blur-xs hover:brightness-95 ${
                          checked
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white/92 text-pln-navy ring-1 ring-slate-200'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => togglePhotoCheck(p.id)}
                          aria-label={`Centang foto ${p.title}`}
                          className="size-3.5 cursor-pointer accent-emerald-600"
                        />
                        <span>{checked ? 'Dicek' : 'Cek'}</span>
                      </label>
                    </div>
                    <div className="flex flex-1 flex-col justify-between space-y-2 p-3.5">
                      <div>
                        {(p.seksi || p.subItem) && (
                          <div className="mb-1 flex flex-wrap gap-1">
                            {p.seksi && (
                              <span className="rounded bg-cyan-50 px-1.5 py-0.5 text-[10px] font-bold text-pln-dark">
                                {p.seksi}
                              </span>
                            )}
                            {p.subItem && (
                              <span className="rounded bg-pln-navy px-1.5 py-0.5 font-mono text-[10px] font-bold text-pln-yellow">
                                {p.subItem}
                              </span>
                            )}
                          </div>
                        )}
                        <p className="text-xs font-extrabold leading-snug text-pln-navy">
                          {p.title}
                        </p>
                      </div>
                      <Meta e={p} />
                      {p.file && getFileDownloadHref(p.file) && (
                        <div className="no-print flex items-center gap-1.5 border-t border-slate-100 pt-2.5">
                          <a
                            href={getFileDownloadHref(p.file)!}
                            download={p.file.name}
                            className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-pln-navy px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-pln-dark"
                          >
                            <Download className="size-3.5 text-pln-yellow" />
                            Unduh ({fmtSize(p.file.size)})
                          </a>
                          {getFileZipHref(p.file) && (
                            <a
                              href={getFileZipHref(p.file)!}
                              download={`${p.file.name}.zip`}
                              title="Unduh terkompresi ZIP lossless (kualitas asli)"
                              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-bold text-pln-navy transition hover:border-pln hover:bg-cyan-50/50"
                            >
                              <FileArchive className="size-3.5 text-pln" />
                              ZIP
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="no-print mt-4 flex justify-center">
            <Button variant="accent" onClick={() => setPhotoModal(true)}>
              <Plus className="size-4" />
              Tambah Dokumentasi
            </Button>
          </div>
        </Card>

        {/* Section 04: Supervisor Verification Checklist */}
        <Card className="print-block">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2.5">
              <span className="grid size-8 place-items-center rounded-lg bg-pln-navy font-mono text-xs font-extrabold text-pln-yellow">
                04
              </span>
              <h2 className="text-base font-extrabold text-pln-navy sm:text-lg">
                Checklist Kesesuaian Pengawas
              </h2>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={toggleAllChecklist}
                className="no-print inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-bold text-pln-navy transition hover:border-pln hover:bg-cyan-50/50"
              >
                {allPointsChecked ? 'Batal Centang Semua' : 'Centang Semua'}
              </button>
              <span className="font-mono text-xs font-bold text-pln-dark">
                {checkedPoints}/{CHECKLIST_ITEMS.length} Poin Dicentang
              </span>
            </div>
          </div>
          <p className="no-print mb-4 text-sm text-slate-500">
            Centang poin kesesuaian maupun dokumen/foto apa saja yang sudah diunggah dan sesuai
            dengan pelaksanaan di lapangan. Tidak ada syarat wajib mencentang seluruh poin.
          </p>
          <ul className="space-y-2.5">
            {CHECKLIST_ITEMS.map((t, i) => {
              const checked = job.checklist[i]
              return (
                <li key={i}>
                  <label
                    className={`flex min-h-12 cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition hover:border-pln-light hover:bg-cyan-50/40 ${
                      checked
                        ? 'border-emerald-200 bg-emerald-50/70'
                        : 'border-slate-200/80 bg-slate-50/70'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggle(i)}
                      className="mt-0.5 size-5 shrink-0 cursor-pointer accent-emerald-600"
                    />
                    <span className="mt-0.5 font-mono text-xs font-bold text-slate-400">
                      {String(i + 1).padStart(2, '0')}.
                    </span>
                    <span className="text-sm font-semibold text-pln-navy">{t}</span>
                  </label>
                </li>
              )
            })}
          </ul>
          {job.checkedAt && (
            <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock className="size-3.5 text-pln" />
              Terakhir diperiksa: {job.checkedAt}
            </p>
          )}
        </Card>

        {/* Bottom Verification Action Bar */}
        <div className="no-print">
          {verified ? (
            <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5 sm:flex-row">
              <div className="flex items-center gap-3">
                <span className="grid size-11 place-items-center rounded-xl bg-emerald-600 text-white shadow-sm">
                  <ShieldCheck className="size-6" />
                </span>
                <div>
                  <p className="text-base font-extrabold text-emerald-900">
                    Laporan Telah Terverifikasi
                  </p>
                  <p className="text-xs font-medium text-emerald-700">
                    Diverifikasi Pengawas ({checkedPoints}/{CHECKLIST_ITEMS.length} poin ·{' '}
                    {docsCheckedCount}/{docsList.length} dokumen · {photosCheckedCount}/
                    {photoList.length} foto dicentang).
                  </p>
                </div>
              </div>
              <Button variant="secondary" onClick={() => window.print()}>
                <Printer className="size-4" />
                Cetak Arsip PDF
              </Button>
            </div>
          ) : (
            <div className="pln-command-bg flex flex-col items-start justify-between gap-4 rounded-2xl p-5 text-white shadow-lg sm:flex-row sm:items-center">
              <div className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/10 text-pln-yellow ring-1 ring-white/15">
                  <BadgeCheck className="size-6" />
                </span>
                <div>
                  <p className="text-base font-extrabold">Siap untuk Verifikasi Laporan</p>
                  <p className="mt-0.5 text-xs text-cyan-200/85">
                    Tercentang: {checkedPoints}/{CHECKLIST_ITEMS.length} poin checklist ·{' '}
                    {docsCheckedCount}/{docsList.length} dokumen · {photosCheckedCount}/
                    {photoList.length} foto. Klik verifikasi kapan saja.
                  </p>
                </div>
              </div>
              <Button
                variant="success"
                size="lg"
                onClick={onVerify}
                className="w-full shrink-0 sm:w-auto"
              >
                <BadgeCheck className="size-5" />
                Verifikasi Laporan
              </Button>
            </div>
          )}
        </div>
      </main>

      <AddDocModal
        open={docModal}
        onClose={() => setDocModal(false)}
        fixedJob={job}
        onSave={(updated) => onChange(updated)}
      />

      <AddPhotoModal
        open={photoModal}
        onClose={() => setPhotoModal(false)}
        fixedJob={job}
        onSave={(updated) => onChange(updated)}
      />
    </div>
  )
}

function Pic({ e }: { e?: PhotoDocItem }) {
  return e?.file ? (
    <img src={e.file.url} alt={e.file.name} className="aspect-[4/3] w-full object-cover" />
  ) : (
    <div className="grid aspect-[4/3] place-items-center bg-slate-100 text-slate-400">
      <div className="text-center">
        <ImageOff className="mx-auto size-6" />
        <p className="mt-1 text-[11px] font-bold">Belum diunggah</p>
      </div>
    </div>
  )
}

function Meta({ e }: { e?: PhotoDocItem }) {
  if (!e?.ts) return null
  return (
    <div className="space-y-1 text-[11px] text-slate-500">
      <p className="flex items-center gap-1">
        <Clock className="size-3 shrink-0 text-pln" />
        <span className="truncate">{e.ts}</span>
      </p>
    </div>
  )
}
