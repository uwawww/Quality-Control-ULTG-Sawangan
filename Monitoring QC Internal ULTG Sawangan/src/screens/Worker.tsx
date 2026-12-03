import { useMemo, useState } from 'react'
import {
  CalendarDays,
  ClipboardList,
  ArrowUpRight,
  Zap,
  FileText,
  Camera,
  CheckCircle2,
  Clock4,
  Layers,
  Briefcase,
  RefreshCw,
  Search,
} from 'lucide-react'
import Navbar from '../components/Navbar'
import { Badge, Button, Card, EmptyState, Input, ProgressBar } from '../components/ui'
import {
  counts,
  fmtDateTime,
  GROUPS,
  initialsOf,
  isJobVisibleToWorker,
  type Job,
  type Status,
  type WorkerAccount,
} from '../data'
import ultgSawanganBg from '../assets/ultg-sawangan-bg.jpg'

const ACCENT_EDGE: Record<Status, string> = {
  'Belum Lengkap': 'border-l-pln-red',
  'Sedang Diisi': 'border-l-pln-yellow',
  'Menunggu Verifikasi': 'border-l-pln-light',
  Terverifikasi: 'border-l-emerald-500',
}

export default function Worker({
  jobs,
  worker,
  onOpen,
  onRefresh,
  onLogout,
}: {
  jobs: Job[]
  worker: WorkerAccount
  onOpen: (id: string) => void
  onRefresh?: () => Promise<void> | void
  onLogout: () => void
}) {
  const [refreshing, setRefreshing] = useState(false)
  const [seksiFilter, setSeksiFilter] = useState<string>('Semua')
  const [query, setQuery] = useState('')

  const mine = useMemo(() => jobs.filter((j) => isJobVisibleToWorker(j, worker)), [jobs, worker])
  const firstName = worker.name.trim().split(/\s+/)[0] || worker.name

  const verifiedCount = mine.filter((j) => j.status === 'Terverifikasi').length
  const activeCount = mine.filter((j) => j.status !== 'Terverifikasi').length

  const sectionTabs = useMemo(() => {
    const extraTypes = Array.from(
      new Set(
        mine
          .map((j) => j.workType)
          .filter((t): t is string => !!t && !GROUPS.includes(t)),
      ),
    )
    return ['Semua', ...GROUPS, ...extraTypes]
  }, [mine])

  const shown = useMemo(() => {
    const s = query.trim().toLowerCase()
    return mine.filter((j) => {
      if (seksiFilter !== 'Semua' && j.workType !== seksiFilter) return false
      if (!s) return true
      return [j.id, j.title, j.workType ?? '', ...(j.subItems ?? [])]
        .join(' ')
        .toLowerCase()
        .includes(s)
    })
  }, [mine, seksiFilter, query])

  const handleRefresh = async () => {
    if (!onRefresh) return
    setRefreshing(true)
    await onRefresh()
    setTimeout(() => setRefreshing(false), 300)
  }

  return (
    <div className="min-h-screen pb-12">
      <Navbar
        name={worker.name}
        sub={`NIP ${worker.nip}`}
        role="Pelaksana"
        initials={initialsOf(worker.name)}
        onLogout={onLogout}
      />

      <main className="mx-auto max-w-7xl space-y-7 px-4 py-6 sm:px-6 sm:py-8">
        {/* Command Center Welcome Banner */}
        <section className="relative overflow-hidden rounded-3xl bg-pln-navy p-6 text-white shadow-[0_16px_42px_rgba(9,35,54,0.24)] sm:p-8">
          <img
            src={ultgSawanganBg}
            alt="Kantor PLN ULTG Sawangan"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[88%_30%]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#051829]/92 via-[#07243b]/76 via-58% to-[#051829]/18" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#041422]/60 via-transparent to-[#041422]/25" />

          <div className="relative max-w-xl">
            <div className="inline-flex items-center gap-1.5 rounded-lg bg-white/14 px-3 py-1 text-xs font-bold text-pln-yellow ring-1 ring-white/20 backdrop-blur-xs">
              <Zap className="size-3.5 fill-current" />
              Ruang Kerja Pelaksana · {worker.unit}
            </div>
            <h1 className="mt-3 text-2xl font-extrabold tracking-tight drop-shadow-xs sm:text-4xl">
              Halo, {firstName}!
            </h1>
            <p className="mt-2 text-sm leading-relaxed text-cyan-50/90 sm:text-base">
              Pilih item pengerjaan di bawah untuk langsung menambahkan dokumen dan dokumentasi
              foto kegiatan.
            </p>

            {/* Compact Mini Telemetry */}
            <div className="mt-5 grid max-w-md grid-cols-3 gap-2.5">
              <div className="rounded-2xl border border-white/18 bg-[#061c2e]/55 px-3.5 py-2.5 backdrop-blur-md">
                <div className="flex items-center gap-1.5">
                  <Layers className="size-3.5 text-cyan-300" />
                  <p className="font-mono text-xl font-extrabold leading-none">{mine.length}</p>
                </div>
                <p className="mt-1 text-[11px] font-medium text-cyan-100/80">Total Pengerjaan</p>
              </div>
              <div className="rounded-2xl border border-white/18 bg-[#061c2e]/55 px-3.5 py-2.5 backdrop-blur-md">
                <div className="flex items-center gap-1.5">
                  <Clock4 className="size-3.5 text-pln-yellow" />
                  <p className="font-mono text-xl font-extrabold leading-none text-pln-yellow">
                    {activeCount}
                  </p>
                </div>
                <p className="mt-1 text-[11px] font-medium text-cyan-100/80">Perlu Proses</p>
              </div>
              <div className="rounded-2xl border border-white/18 bg-[#061c2e]/55 px-3.5 py-2.5 backdrop-blur-md">
                <div className="flex items-center gap-1.5">
                  <CheckCircle2 className="size-3.5 text-emerald-400" />
                  <p className="font-mono text-xl font-extrabold leading-none text-emerald-300">
                    {verifiedCount}
                  </p>
                </div>
                <p className="mt-1 text-[11px] font-medium text-cyan-100/80">Terverifikasi</p>
              </div>
            </div>
          </div>
        </section>

        <section className="space-y-4">
          <div className="flex flex-col justify-between gap-3 md:flex-row md:items-center">
            <h2 className="pln-section-heading text-lg font-extrabold text-pln-navy sm:text-xl">
              Daftar Item Pekerjaan
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative w-full sm:w-64">
                <Search className="pointer-events-none absolute left-3 top-3.5 size-4 text-slate-400" />
                <Input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Cari nomor atau kegiatan…"
                  className="bg-white pl-9"
                  aria-label="Cari item pekerjaan"
                />
              </div>
              {onRefresh && (
                <Button variant="secondary" size="sm" loading={refreshing} onClick={handleRefresh}>
                  <RefreshCw className="size-3.5" />
                  Perbarui
                </Button>
              )}
            </div>
          </div>

          {/* Section Filter Pills */}
          {mine.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {sectionTabs.map((sec) => {
                const cnt =
                  sec === 'Semua' ? mine.length : mine.filter((j) => j.workType === sec).length
                const active = seksiFilter === sec
                return (
                  <button
                    key={sec}
                    type="button"
                    onClick={() => setSeksiFilter(sec)}
                    className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'bg-pln-navy text-white shadow-xs'
                        : 'border border-slate-200 bg-white text-slate-600 hover:border-pln-light hover:text-pln-navy'
                    }`}
                  >
                    <span>{sec}</span>
                    <span
                      className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                        active ? 'bg-pln-yellow text-pln-navy' : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      {cnt}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {shown.length === 0 ? (
            <EmptyState
              icon={<ClipboardList className="size-7" />}
              title={
                mine.length === 0
                  ? 'Belum ada item pekerjaan'
                  : 'Item pekerjaan tidak ditemukan'
              }
              text={
                mine.length === 0
                  ? 'Item pekerjaan ditambahkan oleh Pengawas. Silakan cek kembali nanti.'
                  : 'Ubah kata kunci pencarian atau pilih seksi lainnya.'
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {shown.map((j) => {
                const c = counts(j)
                const isNew = c.done === 0 && j.status === 'Belum Lengkap'
                return (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => onOpen(j.id)}
                    className="group text-left focus:outline-none"
                  >
                    <Card
                      hoverable
                      className={`flex h-full flex-col border-l-4 ${ACCENT_EDGE[j.status]} !p-0 overflow-hidden`}
                    >
                      <div className="flex flex-1 flex-col p-5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-1.5">
                            <span className="rounded-md bg-pln-navy px-2 py-0.5 font-mono text-[11px] font-bold text-pln-yellow">
                              #{j.id}
                            </span>
                            {isNew && (
                              <span className="rounded-md bg-amber-100 px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-amber-800">
                                SIAP DIISI
                              </span>
                            )}
                          </div>
                          <Badge status={j.status} />
                        </div>

                        {j.workType && (
                          <span className="mt-2.5 inline-flex w-fit items-center gap-1 rounded-md bg-cyan-50 px-2 py-0.5 text-[11px] font-bold text-pln-dark ring-1 ring-pln/20">
                            <Briefcase className="size-3" />
                            {j.workType}
                          </span>
                        )}

                        <h3 className="mt-2 line-clamp-2 min-h-12 text-base font-extrabold leading-snug text-pln-navy transition group-hover:text-pln">
                          {j.title}
                        </h3>

                        {j.subItems && j.subItems.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1">
                            {j.subItems.map((s) => (
                              <span
                                key={s}
                                className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] font-bold text-pln-navy"
                              >
                                {s}
                              </span>
                            ))}
                          </div>
                        )}

                        <p className="mt-2.5 flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <CalendarDays className="size-3.5 text-pln" />
                          {fmtDateTime(j.date, j.time)}
                        </p>

                        {/* Breakdown Chips */}
                        <div className="mt-4 grid grid-cols-2 gap-2">
                          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
                            <FileText className="size-4 text-pln" />
                            <div className="leading-tight">
                              <p className="text-[10px] font-bold uppercase text-slate-400">
                                Dokumen
                              </p>
                              <p className="font-mono text-xs font-extrabold text-pln-navy">
                                {c.docs} berkas
                              </p>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 ring-1 ring-slate-200/70">
                            <Camera className="size-4 text-pln" />
                            <div className="leading-tight">
                              <p className="text-[10px] font-bold uppercase text-slate-400">Foto</p>
                              <p className="font-mono text-xs font-extrabold text-pln-navy">
                                {c.photos} foto
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="mt-4">
                          <ProgressBar value={c.pct} />
                        </div>
                      </div>

                      <div className="flex items-center justify-between border-t border-slate-100 bg-slate-50/80 px-5 py-3 text-xs font-bold text-pln-dark transition group-hover:bg-pln-navy group-hover:text-pln-yellow">
                        <span>
                          {isNew ? 'Tambah Dokumen & Dokumentasi' : 'Buka & Lengkapi QC'}
                        </span>
                        <ArrowUpRight className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                      </div>
                    </Card>
                  </button>
                )
              })}
            </div>
          )}
        </section>
      </main>
    </div>
  )
}
