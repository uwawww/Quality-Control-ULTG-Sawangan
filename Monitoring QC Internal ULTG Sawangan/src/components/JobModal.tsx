import { useState } from 'react'
import { Plus, Trash2, Lock, CalendarDays, Users, Shield, Briefcase, CheckCircle2 } from 'lucide-react'
import { Button, Field, Input, Modal } from './ui'
import {
  CHECKLIST_ITEMS,
  WORK_TYPES,
  dayName,
  emptyDocs,
  fmtTs,
  localNow,
  localToday,
  localTzLabel,
  type Job,
  type WorkerAccount,
} from '../data'

export default function JobModal({
  open,
  onClose,
  onSave,
  workers = [],
  submitLabel = 'Tambahkan & Kirim ke Pelaksana',
}: {
  open: boolean
  onClose: () => void
  onSave: (j: Job) => void
  workers?: WorkerAccount[]
  submitLabel?: string
}) {
  const makeInit = () => ({
    date: localToday(),
    time: localNow(),
    workType: WORK_TYPES[0],
    customWorkType: '',
    title: '',
    pp: '',
    pk3: '',
    pm: '',
    assignMode: 'all' as 'all' | 'selected',
    assignedNips: [] as string[],
    team: [''],
  })

  const [f, setF] = useState(makeInit)
  const [err, setErr] = useState<Record<string, string>>({})

  const set = <K extends keyof ReturnType<typeof makeInit>>(
    k: K,
    v: ReturnType<typeof makeInit>[K],
  ) => setF((p) => ({ ...p, [k]: v }))

  const close = () => {
    setF(makeInit())
    setErr({})
    onClose()
  }

  const toggleWorkerNip = (w: WorkerAccount) => {
    setF((p) => {
      const exists = p.assignedNips.includes(w.nip)
      const nextNips = exists
        ? p.assignedNips.filter((n) => n !== w.nip)
        : [...p.assignedNips, w.nip]
      const cleanTeam = p.team.filter((t) => t.trim() !== '')
      let nextTeam = cleanTeam
      if (!exists && !cleanTeam.some((t) => t.toLowerCase() === w.name.toLowerCase())) {
        nextTeam = [...cleanTeam, w.name]
      }
      return {
        ...p,
        assignedNips: nextNips,
        team: nextTeam.length ? nextTeam : [''],
      }
    })
  }

  const save = () => {
    const e: Record<string, string> = {}
    const resolvedWorkType =
      f.workType === '__custom__' ? f.customWorkType.trim() : f.workType.trim()

    if (!f.date) e.date = 'Tanggal wajib dipilih.'
    if (!f.time) e.time = 'Jam wajib diisi.'
    if (!resolvedWorkType) e.workType = 'Tipe pengerjaan wajib diisi.'
    if (f.assignMode === 'selected' && f.assignedNips.length === 0) {
      e.assigned = 'Pilih minimal 1 akun pelaksana, atau pilih "Semua Pelaksana".'
    }

    setErr(e)
    if (Object.keys(e).length) return

    const finalTitle = f.title.trim() || `${resolvedWorkType} - ULTG Sawangan`
    const cleanTeam = f.team.map((t) => t.trim()).filter(Boolean)
    const assignedNames = workers
      .filter((w) => f.assignedNips.includes(w.nip))
      .map((w) => w.name)
    const finalTeam =
      cleanTeam.length > 0
        ? cleanTeam
        : assignedNames.length > 0
          ? assignedNames
          : ['Tim Pelaksana ULTG Sawangan']

    const newJob: Job = {
      id: 'J' + String(Date.now()).slice(-5),
      owner: 'me',
      assignedNips: f.assignMode === 'selected' ? f.assignedNips : undefined,
      workType: resolvedWorkType,
      date: f.date,
      time: f.time,
      createdAt: fmtTs(),
      title: finalTitle,
      unit: 'ULTG Sawangan',
      pp: f.pp.trim() || '-',
      pk3: f.pk3.trim() || '-',
      pm: f.pm.trim() || '-',
      team: finalTeam,
      docs: emptyDocs(),
      photos: {},
      photoItems: [],
      status: 'Belum Lengkap',
      checklist: CHECKLIST_ITEMS.map(() => false),
      adminChecked: false,
      docChecks: {},
      photoChecks: {},
    }

    onSave(newJob)
    setF(makeInit())
    setErr({})
  }

  return (
    <Modal
      open={open}
      onClose={close}
      wide
      title="Tambah Item Pengerjaan Baru"
      subtitle="Setelah disimpan, item langsung tampil di halaman Pelaksana untuk pengisian dokumen & dokumentasi foto"
      footer={
        <>
          <Button variant="ghost" onClick={close}>
            Batal
          </Button>
          <Button variant="accent" onClick={save}>
            <Plus className="size-4" />
            {submitLabel}
          </Button>
        </>
      }
    >
      <div className="space-y-5">
        {/* 1. Tipe & Judul Pengerjaan */}
        <div className="space-y-4 rounded-2xl border border-pln/20 bg-cyan-50/40 p-4">
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-pln-dark">
            <Briefcase className="size-4 text-pln" /> Tipe & Detail Pengerjaan
          </p>

          <div>
            <span className="mb-2 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Pilih Tipe Pengerjaan *
            </span>
            <div className="grid gap-2 sm:grid-cols-2">
              {WORK_TYPES.map((wt) => {
                const active = f.workType === wt
                return (
                  <button
                    key={wt}
                    type="button"
                    onClick={() => set('workType', wt)}
                    className={`flex min-h-10 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition ${
                      active
                        ? 'border-pln bg-pln-navy text-white shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:border-pln-light hover:text-pln-navy'
                    }`}
                  >
                    <span className="leading-snug">{wt}</span>
                    {active && <CheckCircle2 className="size-4 shrink-0 text-pln-yellow" />}
                  </button>
                )
              })}
              <button
                type="button"
                onClick={() => set('workType', '__custom__')}
                className={`flex min-h-10 items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left text-xs font-bold transition sm:col-span-2 ${
                  f.workType === '__custom__'
                    ? 'border-pln bg-pln-navy text-white shadow-xs'
                    : 'border-dashed border-slate-300 bg-white text-slate-600 hover:border-pln-light hover:text-pln-navy'
                }`}
              >
                <span>+ Tipe Pengerjaan Lainnya (Ketik Manual)</span>
                {f.workType === '__custom__' && (
                  <CheckCircle2 className="size-4 shrink-0 text-pln-yellow" />
                )}
              </button>
            </div>

            {f.workType === '__custom__' && (
              <div className="mt-2.5">
                <Input
                  value={f.customWorkType}
                  onChange={(e) => set('customWorkType', e.target.value)}
                  invalid={!!err.workType}
                  placeholder="Contoh: Pemeliharaan Gardu Induk 150 kV"
                />
              </div>
            )}
            {err.workType && (
              <p className="mt-1 text-xs font-semibold text-pln-red" role="alert">
                {err.workType}
              </p>
            )}
          </div>

          <Field
            label="Judul / Lokasi Pengerjaan"
            hint="Opsional — jika dikosongkan otomatis mengikuti Tipe Pengerjaan."
          >
            <Input
              value={f.title}
              onChange={(e) => set('title', e.target.value)}
              placeholder="Contoh: HAR Bay Penghantar Tomohon 1 - GI Sawangan"
              className="bg-white"
            />
          </Field>
        </div>

        {/* 2. Jadwal & Lokasi Unit */}
        <div className="space-y-4 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-pln-dark">
            <CalendarDays className="size-4 text-pln" /> Jadwal & Unit Pelaksana
          </p>
          <div className="grid gap-4 sm:grid-cols-2">
            <DatePicker value={f.date} onChange={(v) => set('date', v)} error={err.date} />
            <Field
              label="Jam Pelaksanaan"
              error={err.time}
              hint={`Otomatis sesuai ${localTzLabel()}, dapat diubah.`}
            >
              <Input
                type="time"
                value={f.time}
                onChange={(e) => set('time', e.target.value)}
                invalid={!!err.time}
                className="font-mono"
              />
            </Field>
            <Field label="Unit Pelaksana">
              <div className="relative">
                <Input value="ULTG Sawangan" disabled readOnly className="pr-10 font-bold" />
                <Lock className="absolute right-3 top-3.5 size-4 text-slate-400" />
              </div>
            </Field>
          </div>
        </div>

        {/* 3. Penugasan Pelaksana */}
        <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
          <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-pln-dark">
            <Users className="size-4 text-pln" /> Kirim ke Akun Pelaksana
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => set('assignMode', 'all')}
              className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                f.assignMode === 'all'
                  ? 'border-pln bg-pln-navy text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-pln-light'
              }`}
            >
              Semua Pelaksana
            </button>
            <button
              type="button"
              onClick={() => set('assignMode', 'selected')}
              className={`min-h-10 rounded-xl border px-3 py-2 text-xs font-bold transition ${
                f.assignMode === 'selected'
                  ? 'border-pln bg-pln-navy text-white'
                  : 'border-slate-200 bg-white text-slate-600 hover:border-pln-light'
              }`}
            >
              Pilih Pelaksana Tertentu
            </button>
          </div>

          {f.assignMode === 'selected' && (
            <div className="space-y-2 pt-1">
              <p className="text-xs text-slate-500">
                Centang akun pelaksana terdaftar yang berhak mengisi item ini:
              </p>
              <div className="flex flex-wrap gap-2">
                {workers.map((w) => {
                  const picked = f.assignedNips.includes(w.nip)
                  return (
                    <button
                      key={w.nip}
                      type="button"
                      onClick={() => toggleWorkerNip(w)}
                      className={`inline-flex items-center gap-2 rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                        picked
                          ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                          : 'border-slate-200 bg-white text-slate-700 hover:border-pln'
                      }`}
                    >
                      <CheckCircle2
                        className={`size-3.5 ${picked ? 'text-emerald-600' : 'text-slate-300'}`}
                      />
                      <span>{w.name}</span>
                      <span className="font-mono text-[10px] text-slate-500">({w.nip})</span>
                    </button>
                  )
                })}
              </div>
              {err.assigned && (
                <p className="text-xs font-semibold text-pln-red" role="alert">
                  {err.assigned}
                </p>
              )}
            </div>
          )}

          {/* Daftar Nama Tim Pelaksana */}
          <div className="pt-2">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-600">
                Daftar Nama Tim Lapangan (opsional)
              </span>
              <Button
                type="button"
                variant="secondary"
                size="sm"
                onClick={() => setF((p) => ({ ...p, team: [...p.team, ''] }))}
              >
                <Plus className="size-3.5" /> Tambah Anggota
              </Button>
            </div>
            <div className="space-y-2">
              {f.team.map((n, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-white font-mono text-xs font-bold text-pln-navy ring-1 ring-slate-200">
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <Input
                    value={n}
                    onChange={(e) =>
                      setF((p) => ({
                        ...p,
                        team: p.team.map((x, k) => (k === i ? e.target.value : x)),
                      }))
                    }
                    placeholder={`Nama anggota ${i + 1} (opsional)`}
                  />
                  <button
                    type="button"
                    disabled={f.team.length === 1}
                    onClick={() =>
                      setF((p) => ({ ...p, team: p.team.filter((_, k) => k !== i) }))
                    }
                    aria-label="Hapus anggota"
                    className="grid size-11 shrink-0 place-items-center rounded-xl text-pln-red transition hover:bg-rose-100/70 disabled:opacity-30 disabled:hover:bg-transparent"
                  >
                    <Trash2 className="size-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* 4. Struktur Pengawas (opsional) */}
        <div className="rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
          <p className="mb-3 flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-pln-dark">
            <Shield className="size-4 text-pln" /> Struktur Pengawas (opsional)
          </p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="PP (Pekerjaan)">
              <Input
                value={f.pp}
                onChange={(e) => set('pp', e.target.value)}
                placeholder="Nama PP"
              />
            </Field>
            <Field label="PK3 (Pengawas K3)">
              <Input
                value={f.pk3}
                onChange={(e) => set('pk3', e.target.value)}
                placeholder="Nama PK3"
              />
            </Field>
            <Field label="PM (Manuver)">
              <Input
                value={f.pm}
                onChange={(e) => set('pm', e.target.value)}
                placeholder="Nama PM"
              />
            </Field>
          </div>
        </div>
      </div>
    </Modal>
  )
}

const BULAN = [
  'Januari',
  'Februari',
  'Maret',
  'April',
  'Mei',
  'Juni',
  'Juli',
  'Agustus',
  'September',
  'Oktober',
  'November',
  'Desember',
]

/** Pemilih tanggal berurutan: Hari (nama otomatis) - Tanggal - Bulan - Tahun */
function DatePicker({
  value,
  onChange,
  error,
}: {
  value: string
  onChange: (v: string) => void
  error?: string
}) {
  const [y, m, d] = value.split('-').map(Number)
  const thisYear = Number(localToday().slice(0, 4))
  const years = Array.from({ length: 5 }, (_, i) => thisYear - 1 + i)
  const daysIn = new Date(y, m, 0).getDate()
  const emit = (ny: number, nm: number, nd: number) => {
    const dd = Math.min(nd, new Date(ny, nm, 0).getDate())
    onChange(`${ny}-${String(nm).padStart(2, '0')}-${String(dd).padStart(2, '0')}`)
  }
  const cls =
    'min-h-11 w-full rounded-xl border border-slate-300/90 bg-white px-2.5 text-sm font-semibold text-pln-navy transition focus:border-pln focus:outline-none focus:ring-4 focus:ring-pln-light/20'

  return (
    <div className="sm:col-span-2">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
        Hari / Tanggal
      </span>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-[1.2fr_0.8fr_1.4fr_1fr]">
        <div className="flex min-h-11 items-center justify-center rounded-xl bg-pln-navy px-3 text-sm font-bold text-pln-yellow">
          {dayName(value)}
        </div>
        <select
          aria-label="Tanggal"
          className={cls}
          value={d}
          onChange={(e) => emit(y, m, Number(e.target.value))}
        >
          {Array.from({ length: daysIn }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
        <select
          aria-label="Bulan"
          className={cls}
          value={m}
          onChange={(e) => emit(y, Number(e.target.value), d)}
        >
          {BULAN.map((n, i) => (
            <option key={n} value={i + 1}>
              {n}
            </option>
          ))}
        </select>
        <select
          aria-label="Tahun"
          className={cls}
          value={y}
          onChange={(e) => emit(Number(e.target.value), m, d)}
        >
          {years.map((n) => (
            <option key={n} value={n}>
              {n}
            </option>
          ))}
        </select>
      </div>
      {error && (
        <span className="mt-1 block text-xs font-semibold text-pln-red" role="alert">
          {error}
        </span>
      )}
    </div>
  )
}
