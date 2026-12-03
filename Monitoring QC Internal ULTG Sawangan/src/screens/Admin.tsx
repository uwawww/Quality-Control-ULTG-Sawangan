import { useMemo, useState } from 'react'
import {
  Plus,
  CheckCircle2,
  ClipboardList,
  Hourglass,
  BadgeCheck,
  Search,
  Eye,
  SearchX,
  Zap,
  Users,
  CheckSquare,
  Briefcase,
  Trash2,
} from 'lucide-react'
import Navbar from '../components/Navbar'
import JobModal from '../components/JobModal'
import { Badge, Button, Card, EmptyState, Input, Modal, ProgressBar } from '../components/ui'
import {
  CHECKLIST_ITEMS,
  counts,
  fmtDateTime,
  fmtTs,
  getJobDocs,
  getJobPhotoItems,
  type Job,
  type Status,
  type WorkerAccount,
} from '../data'
import ultgSawanganBg from '../assets/ultg-sawangan-bg.jpg'

const STATUS_OPTIONS: ('Semua' | Status)[] = [
  'Semua',
  'Belum Lengkap',
  'Sedang Diisi',
  'Menunggu Verifikasi',
  'Terverifikasi',
]

export default function Admin({
  jobs,
  workers,
  onAdd,
  onOpen,
  onChange,
  onBulkChange,
  onDelete,
  onLogout,
}: {
  jobs: Job[]
  workers: WorkerAccount[]
  onAdd: (j: Job) => void
  onOpen: (id: string) => void
  onChange: (j: Job) => void
  onBulkChange: (updater: (prev: Job[]) => Job[]) => void
  onDelete: (ids: string[]) => void
  onLogout: () => void
}) {
  const [modal, setModal] = useState(false)
  const [deleteTarget, setDeleteTarget] = useState<{ ids: string[]; label: string } | null>(null)
  const [toast, setToast] = useState('')
  const [q, setQ] = useState('')
  const [st, setSt] = useState<'Semua' | Status>('Semua')

  const flash = (msg: string) => {
    setToast(msg)
    setTimeout(() => setToast(''), 3200)
  }

  const totalCount = jobs.length
  const waitCount = jobs.filter((j) => j.status === 'Menunggu Verifikasi').length
  const verifiedCount = jobs.filter((j) => j.status === 'Terverifikasi').length

  const stats = [
    {
      filter: 'Semua' as const,
      label: 'Total Pekerjaan Masuk',
      sub: 'Seluruh penugasan aktif',
      value: totalCount,
      pct: 100,
      icon: ClipboardList,
      iconBg: 'bg-pln-navy text-pln-yellow',
      bar: 'bg-pln-light',
    },
    {
      filter: 'Menunggu Verifikasi' as const,
      label: 'Menunggu Verifikasi',
      sub: 'Perlu pemeriksaan pengawas',
      value: waitCount,
      pct: totalCount ? Math.round((waitCount / totalCount) * 100) : 0,
      icon: Hourglass,
      iconBg: 'bg-amber-400 text-pln-navy',
      bar: 'bg-amber-400',
    },
    {
      filter: 'Terverifikasi' as const,
      label: 'Terverifikasi',
      sub: 'Lolos checklist kesesuaian',
      value: verifiedCount,
      pct: totalCount ? Math.round((verifiedCount / totalCount) * 100) : 0,
      icon: BadgeCheck,
      iconBg: 'bg-emerald-500 text-white',
      bar: 'bg-emerald-500',
    },
  ]

  const rows = useMemo(() => {
    const s = q.toLowerCase()
    return jobs.filter(
      (j) =>
        (st === 'Semua' || j.status === st) &&
        (!s ||
          [j.id, j.workType ?? '', j.title, ...(j.subItems ?? []), ...j.team, j.pp, j.pk3, j.pm]
            .join(' ')
            .toLowerCase()
            .includes(s)),
    )
  }, [jobs, q, st])

  const checkedRows = rows.filter((j) => !!j.adminChecked)
  const checkedCount = checkedRows.length
  const allRowsChecked = rows.length > 0 && checkedCount === rows.length
  const pendingVerifyChecked = rows.filter((j) => j.adminChecked && j.status !== 'Terverifikasi')

  const confirmDelete = () => {
    if (!deleteTarget) return
    onDelete(deleteTarget.ids)
    flash(
      deleteTarget.ids.length === 1
        ? `Jenis pengerjaan "${deleteTarget.label}" berhasil dihapus.`
        : `${deleteTarget.ids.length} jenis pengerjaan berhasil dihapus.`,
    )
    setDeleteTarget(null)
  }

  const toggleItem = (job: Job) => {
    onChange({ ...job, adminChecked: !job.adminChecked })
  }

  const toggleAllVisible = () => {
    const target = !allRowsChecked
    const ids = new Set(rows.map((r) => r.id))
    onBulkChange((prev) =>
      prev.map((j) => (ids.has(j.id) ? { ...j, adminChecked: target } : j)),
    )
  }

  const verifyCheckedItems = () => {
    if (pendingVerifyChecked.length === 0) return
    const ids = new Set(pendingVerifyChecked.map((j) => j.id))
    const nowTs = fmtTs()
    onBulkChange((prev) =>
      prev.map((j) => {
        if (!ids.has(j.id)) return j
        const docsList = getJobDocs(j)
        const photoList = getJobPhotoItems(j)
        const docChecks: Record<string, boolean> = {}
        docsList.forEach((d, idx) => {
          docChecks[d.id ?? String(idx)] = true
        })
        const photoChecks: Record<string, boolean> = {}
        photoList.forEach((p) => {
          photoChecks[p.id] = true
        })
        return {
          ...j,
          status: 'Terverifikasi',
          adminChecked: true,
          checklist: CHECKLIST_ITEMS.map(() => true),
          checkedAt: nowTs,
          docChecks,
          photoChecks,
        }
      }),
    )
    flash(`${pendingVerifyChecked.length} item pekerjaan berhasil diverifikasi.`)
  }

  return (
    <div className="min-h-screen pb-12">
      <Navbar name="Pengawas ULTG Sawangan" role="Admin" initials="PS" onLogout={onLogout} />

      <main className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 sm:py-8">
        {/* Executive Header Panel */}
        <section className="relative overflow-hidden rounded-3xl bg-pln-navy p-6 text-white shadow-[0_16px_42px_rgba(9,35,54,0.24)] sm:p-8">
          <img
            src={ultgSawanganBg}
            alt="Kantor PLN ULTG Sawangan"
            className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[88%_30%]"
          />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#051829]/92 via-[#07243b]/76 via-58% to-[#051829]/18" />
          <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#041422]/60 via-transparent to-[#041422]/25" />

          <div className="relative max-w-xl">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/14 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-wider text-pln-yellow ring-1 ring-white/20 backdrop-blur-xs">
              <Zap className="size-3.5 fill-current" /> Panel Pengawasan · ULTG Sawangan
            </span>
            <h1 className="mt-2.5 text-2xl font-extrabold tracking-tight drop-shadow-xs sm:text-3xl">
              Dashboard Pengawas QC
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-cyan-50/90">
              Tambahkan tipe pengerjaan untuk langsung dikirim ke pelaksana, centang tiap item yang
              sudah diperiksa, dan verifikasi laporan QC.
            </p>
            <div className="mt-5">
              <Button variant="accent" size="lg" onClick={() => setModal(true)}>
                <Plus className="size-5" />
                Tambah Item Pengerjaan
              </Button>
            </div>
          </div>
        </section>

        {/* Interactive Telemetry Stat Cards */}
        <section className="grid gap-4 sm:grid-cols-3">
          {stats.map((s) => {
            const selected = st === s.filter
            return (
              <button
                key={s.label}
                type="button"
                onClick={() => setSt(s.filter)}
                className="text-left focus:outline-none"
              >
                <Card
                  hoverable
                  className={`relative overflow-hidden !p-5 ${
                    selected ? 'border-pln ring-2 ring-pln/20' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                        {s.label}
                      </p>
                      <p className="mt-2 font-mono text-4xl font-extrabold leading-none text-pln-navy">
                        {s.value}
                      </p>
                      <p className="mt-1.5 text-xs text-slate-500">{s.sub}</p>
                    </div>
                    <div
                      className={`grid size-12 shrink-0 place-items-center rounded-2xl shadow-sm ${s.iconBg}`}
                    >
                      <s.icon className="size-6" />
                    </div>
                  </div>
                  <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full transition-all duration-500 ${s.bar}`}
                      style={{ width: `${s.pct}%` }}
                    />
                  </div>
                </Card>
              </button>
            )
          })}
        </section>

        {/* Main Jobs Directory Card */}
        <Card className="!p-0 overflow-hidden">
          <div className="space-y-4 border-b border-slate-200/80 bg-slate-50/70 p-4 sm:p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
              <div>
                <h2 className="pln-section-heading text-lg font-extrabold text-pln-navy">
                  Daftar Jenis Pengerjaan
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Menampilkan <span className="font-mono font-bold text-pln-navy">{rows.length}</span>{' '}
                  dari {jobs.length} pekerjaan ·{' '}
                  <span className="font-mono font-bold text-emerald-700">
                    {checkedCount}/{rows.length} dicentang
                  </span>
                </p>
              </div>
              <div className="relative w-full md:w-80">
                <Search className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-slate-400" />
                <Input
                  value={q}
                  onChange={(e) => setQ(e.target.value)}
                  placeholder="Cari tipe, judul, tim, pengawas…"
                  className="bg-white pl-10"
                  aria-label="Cari"
                />
              </div>
            </div>

            {/* Status Filter Pills + Quick Check Controls */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map((opt) => {
                  const count =
                    opt === 'Semua' ? jobs.length : jobs.filter((j) => j.status === opt).length
                  const active = st === opt
                  return (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setSt(opt)}
                      className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                        active
                          ? 'bg-pln-navy text-white shadow-xs'
                          : 'border border-slate-200 bg-white text-slate-600 hover:border-pln-light hover:text-pln-navy'
                      }`}
                    >
                      {opt}
                      <span
                        className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                          active ? 'bg-pln-yellow text-pln-navy' : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {count}
                      </span>
                    </button>
                  )
                })}
              </div>

              {rows.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={toggleAllVisible}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-pln-navy transition hover:border-pln hover:bg-cyan-50/50"
                  >
                    <CheckSquare className="size-3.5 text-pln" />
                    {allRowsChecked ? 'Batal Centang Semua' : 'Centang Semua'}
                  </button>
                  {pendingVerifyChecked.length > 0 && (
                    <Button variant="success" size="sm" onClick={verifyCheckedItems}>
                      <BadgeCheck className="size-3.5" />
                      Verifikasi Tercentang ({pendingVerifyChecked.length})
                    </Button>
                  )}
                  {checkedCount > 0 && (
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() =>
                        setDeleteTarget({
                          ids: checkedRows.map((r) => r.id),
                          label: `${checkedCount} jenis pengerjaan tercentang`,
                        })
                      }
                    >
                      <Trash2 className="size-3.5" />
                      Hapus Tercentang ({checkedCount})
                    </Button>
                  )}
                </div>
              )}
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={<SearchX className="size-7" />}
                title="Tidak ada pekerjaan ditemukan"
                text="Ubah kata kunci pencarian atau pilih filter status lainnya."
              />
            </div>
          ) : (
            <>
              {/* Desktop Table */}
              <div className="hidden overflow-x-auto lg:block">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-slate-200 bg-pln-navy/4 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
                    <tr>
                      <th className="w-12 px-4 py-3.5 text-center">
                        <input
                          type="checkbox"
                          checked={allRowsChecked}
                          onChange={toggleAllVisible}
                          aria-label="Centang semua item pekerjaan"
                          className="size-4.5 cursor-pointer rounded accent-emerald-600"
                        />
                      </th>
                      {[
                        'Jadwal',
                        'Tipe & Judul Pekerjaan',
                        'Tim Pelaksana',
                        'Pengawas',
                        'Progress QC',
                        'Status',
                        'Aksi',
                      ].map((h) => (
                        <th key={h} className="px-4 py-3.5">
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rows.map((j) => {
                      const c = counts(j)
                      const checked = !!j.adminChecked
                      return (
                        <tr
                          key={j.id}
                          className={`group transition ${
                            checked
                              ? 'bg-emerald-50/45 hover:bg-emerald-50/75'
                              : 'hover:bg-cyan-50/40'
                          }`}
                        >
                          <td className="px-4 py-4 text-center align-top">
                            <input
                              type="checkbox"
                              checked={checked}
                              onChange={() => toggleItem(j)}
                              aria-label={`Centang pekerjaan ${j.title}`}
                              className="mt-1 size-5 cursor-pointer rounded accent-emerald-600"
                            />
                          </td>
                          <td className="min-w-40 px-4 py-4 align-top">
                            <div className="flex items-center gap-1.5">
                              <span className="inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-pln-navy">
                                #{j.id}
                              </span>
                              {checked && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                  <CheckCircle2 className="size-3" /> Dicek
                                </span>
                              )}
                            </div>
                            <p className="mt-1 text-xs font-medium text-slate-600">
                              {fmtDateTime(j.date, j.time)}
                            </p>
                          </td>
                          <td className="max-w-72 px-4 py-4 align-top">
                            {j.workType && (
                              <span className="mb-1 inline-flex items-center gap-1 rounded-md bg-cyan-50 px-2 py-0.5 text-[10px] font-bold text-pln-dark ring-1 ring-pln/20">
                                <Briefcase className="size-3" />
                                {j.workType}
                              </span>
                            )}
                            <p className="font-bold text-pln-navy">{j.title}</p>
                            {j.subItems && j.subItems.length > 0 && (
                              <div className="mt-1.5 flex flex-wrap gap-1">
                                {j.subItems.map((s) => (
                                  <span
                                    key={s}
                                    className="rounded bg-pln-navy/8 px-1.5 py-0.5 font-mono text-[10px] font-bold text-pln-navy"
                                  >
                                    {s}
                                  </span>
                                ))}
                              </div>
                            )}
                          </td>
                          <td className="px-4 py-4 align-top text-xs text-slate-600">
                            <div className="flex items-start gap-1.5">
                              <Users className="mt-0.5 size-3.5 shrink-0 text-pln" />
                              <span>{j.team.join(', ')}</span>
                            </div>
                          </td>
                          <td className="px-4 py-4 align-top">
                            <div className="space-y-1 text-xs">
                              <p className="flex items-center gap-1.5">
                                <span className="w-8 rounded bg-cyan-50 px-1 text-center font-mono text-[10px] font-bold text-pln-dark">
                                  PP
                                </span>
                                <span className="font-medium text-slate-700">{j.pp}</span>
                              </p>
                              <p className="flex items-center gap-1.5">
                                <span className="w-8 rounded bg-amber-50 px-1 text-center font-mono text-[10px] font-bold text-amber-800">
                                  PK3
                                </span>
                                <span className="font-medium text-slate-700">{j.pk3}</span>
                              </p>
                              <p className="flex items-center gap-1.5">
                                <span className="w-8 rounded bg-slate-100 px-1 text-center font-mono text-[10px] font-bold text-slate-700">
                                  PM
                                </span>
                                <span className="font-medium text-slate-700">{j.pm}</span>
                              </p>
                              {j.extraSupervisors && j.extraSupervisors.length > 0 && (
                                <p className="flex items-center gap-1.5">
                                  <span className="w-8 rounded bg-emerald-50 px-1 text-center font-mono text-[10px] font-bold text-emerald-700">
                                    PGW
                                  </span>
                                  <span className="font-medium text-slate-700">
                                    {j.extraSupervisors.join(', ')}
                                  </span>
                                </p>
                              )}
                            </div>
                          </td>
                          <td className="w-44 px-4 py-4 align-top">
                            <ProgressBar value={c.pct} />
                            <p className="mt-1 font-mono text-[11px] text-slate-500">
                              {c.docs} dok · {c.photos} foto
                            </p>
                          </td>
                          <td className="px-4 py-4 align-top">
                            <Badge status={j.status} />
                          </td>
                          <td className="px-4 py-4 align-top">
                            <div className="flex items-center gap-1.5">
                              <Button
                                variant={j.status === 'Menunggu Verifikasi' ? 'primary' : 'secondary'}
                                size="sm"
                                onClick={() => onOpen(j.id)}
                              >
                                <Eye className="size-3.5" />
                                Detail
                              </Button>
                              <button
                                type="button"
                                onClick={() => setDeleteTarget({ ids: [j.id], label: j.title })}
                                aria-label={`Hapus ${j.title}`}
                                title="Hapus jenis pengerjaan"
                                className="grid size-9 shrink-0 place-items-center rounded-lg border border-rose-200 bg-white text-pln-red transition hover:bg-rose-50"
                              >
                                <Trash2 className="size-4" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {/* Mobile / Tablet List */}
              <div className="divide-y divide-slate-100 lg:hidden">
                {rows.map((j) => {
                  const c = counts(j)
                  const checked = !!j.adminChecked
                  return (
                    <div
                      key={j.id}
                      className={`space-y-3 p-4 transition ${checked ? 'bg-emerald-50/45' : ''}`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <label className="flex cursor-pointer items-start gap-3">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleItem(j)}
                            aria-label={`Centang pekerjaan ${j.title}`}
                            className="mt-1 size-5 shrink-0 cursor-pointer rounded accent-emerald-600"
                          />
                          <div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              <span className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px] font-bold text-pln-navy">
                                #{j.id}
                              </span>
                              {j.workType && (
                                <span className="rounded bg-cyan-50 px-1.5 py-0.5 text-[10px] font-bold text-pln-dark">
                                  {j.workType}
                                </span>
                              )}
                              {checked && (
                                <span className="inline-flex items-center gap-0.5 rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                  <CheckCircle2 className="size-3" /> Dicek
                                </span>
                              )}
                            </div>
                            <p className="mt-1 font-extrabold text-pln-navy">{j.title}</p>
                          </div>
                        </label>
                        <Badge status={j.status} />
                      </div>
                      <p className="text-xs text-slate-500">
                        {fmtDateTime(j.date, j.time)} · {j.team.join(', ')}
                      </p>
                      <div className="flex flex-wrap gap-1.5 text-[11px]">
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          PP: {j.pp}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          PK3: {j.pk3}
                        </span>
                        <span className="rounded-md bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                          PM: {j.pm}
                        </span>
                      </div>
                      <ProgressBar value={c.pct} />
                      <div className="flex items-center gap-2">
                        <Button
                          variant={j.status === 'Menunggu Verifikasi' ? 'primary' : 'secondary'}
                          className="flex-1"
                          onClick={() => onOpen(j.id)}
                        >
                          <Eye className="size-4" />
                          Lihat Detail Laporan
                        </Button>
                        <Button
                          variant="danger"
                          size="md"
                          onClick={() => setDeleteTarget({ ids: [j.id], label: j.title })}
                          aria-label={`Hapus ${j.title}`}
                        >
                          <Trash2 className="size-4" />
                        </Button>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </Card>
      </main>

      <JobModal
        open={modal}
        workers={workers}
        onClose={() => setModal(false)}
        onSave={(j) => {
          setModal(false)
          onAdd(j)
          flash(
            `Item "${j.title}" berhasil ditambahkan & langsung tersedia di akun Pelaksana untuk pengisian dokumen dan foto.`,
          )
        }}
      />

      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Hapus Jenis Pengerjaan?"
        subtitle="Item yang dihapus juga otomatis hilang dari halaman Pekerja"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDeleteTarget(null)}>
              Batal
            </Button>
            <Button variant="danger" onClick={confirmDelete}>
              <Trash2 className="size-4" />
              Ya, Hapus
            </Button>
          </>
        }
      >
        <p className="text-sm text-slate-600">
          Apakah Anda yakin ingin menghapus{' '}
          <span className="font-bold text-pln-navy">“{deleteTarget?.label}”</span>? Seluruh dokumen
          dan foto dokumentasi di dalam item tersebut akan ikut dihapus dari database.
        </p>
      </Modal>

      {toast && (
        <div className="fade-up fixed bottom-6 left-1/2 z-50 flex max-w-md -translate-x-1/2 items-center gap-2.5 rounded-2xl bg-pln-navy px-4 py-3 text-sm font-bold text-white shadow-2xl ring-1 ring-white/15">
          <CheckCircle2 className="size-4 shrink-0 text-pln-yellow" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  )
}
