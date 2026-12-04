import { useEffect, useMemo, useState } from 'react'
import {
  ListChecks,
  Circle,
  ArrowLeft,
  CalendarDays,
  CheckCircle2,
  AlertTriangle,
  Save,
  Send,
  Clock,
  Briefcase,
  Plus,
  Trash2,
  FileText,
  Camera,
  Users,
  Shield,
  ChevronDown,
  ChevronUp,
  UserPlus,
} from 'lucide-react'
import LiveClock from '../components/Clock'
import PlnEnergyBackdrop from '../components/PlnEnergyBackdrop'
import ActivityPicker from '../components/ActivityPicker'
import {
  Badge,
  Button,
  Card,
  EmptyState,
  Field,
  Input,
  Modal,
  ProgressBar,
  Tabs,
  UploadSlot,
} from '../components/ui'
import {
  CHECKLIST_ITEMS,
  DOC_NAMES,
  counts,
  draftStatus,
  fmtTs,
  fmtDateTime,
  getJobDocs,
  getJobPhotoItems,
  type DocItem,
  type FileInfo,
  type Job,
  type PhotoDocItem,
  type SelectedActivity,
  type WorkerAccount,
} from '../data'

const DEFAULT_TEAM_PLACEHOLDER = 'Tim Pelaksana ULTG Sawangan'

export default function InputQC({
  job,
  worker,
  onChange,
  onBack,
  onSubmit,
}: {
  job: Job
  worker?: WorkerAccount
  onChange: (j: Job) => void
  onBack: () => void
  onSubmit: (j: Job) => void
}) {
  const [tab, setTab] = useState<'A' | 'B' | 'C'>('A')
  const [teamOpen, setTeamOpen] = useState(true)
  const [teamInputs, setTeamInputs] = useState<string[]>(() => {
    const clean = (job.team ?? []).filter(
      (m) => m.trim() !== '' && m.trim() !== DEFAULT_TEAM_PLACEHOLDER,
    )
    return clean.length > 0 ? clean : ['']
  })
  const [extraSupInputs, setExtraSupInputs] = useState<string[]>(() =>
    (job.extraSupervisors ?? []).filter((s) => s.trim() !== ''),
  )
  const [confirm, setConfirm] = useState(false)
  const [sending, setSending] = useState(false)
  const [done, setDone] = useState(false)
  const [toast, setToast] = useState('')

  // Modal Tambah Dokumen
  const [docModal, setDocModal] = useState(false)
  const [newDocName, setNewDocName] = useState('')
  const [newDocFile, setNewDocFile] = useState<FileInfo | null>(null)
  const [newDocErr, setNewDocErr] = useState('')

  // Modal Tambah Dokumentasi Foto
  const [photoModal, setPhotoModal] = useState(false)
  const [newActivity, setNewActivity] = useState<SelectedActivity | null>(null)
  const [newPhotoTitle, setNewPhotoTitle] = useState('')
  const [newPhotoFile, setNewPhotoFile] = useState<FileInfo | null>(null)
  const [newPhotoErr, setNewPhotoErr] = useState('')

  const verified = job.status === 'Terverifikasi'
  const docsList = useMemo(() => getJobDocs(job), [job])
  const photoList = useMemo(() => getJobPhotoItems(job), [job])
  const c = counts(job)

  const completedActivityNos = useMemo(
    () =>
      new Set(
        photoList
          .filter((p) => p.file && p.activityNo !== undefined)
          .map((p) => p.activityNo as number),
      ),
    [photoList],
  )

  const update = (next: Job) =>
    onChange({
      ...next,
      status:
        next.status === 'Menunggu Verifikasi' || next.status === 'Terverifikasi'
          ? next.status
          : draftStatus(next),
    })

  const flash = (m: string) => {
    setToast(m)
    setTimeout(() => setToast(''), 2200)
  }

  // --- Tim Pelaksana & Tim Pengawas handlers ---
  useEffect(() => {
    const cleanTeam = (job.team ?? []).filter(
      (m) => m.trim() !== '' && m.trim() !== DEFAULT_TEAM_PLACEHOLDER,
    )
    setTeamInputs(cleanTeam.length > 0 ? cleanTeam : [''])
    setExtraSupInputs((job.extraSupervisors ?? []).filter((s) => s.trim() !== ''))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [job.id])

  const syncTeam = (rows: string[]) => {
    setTeamInputs(rows)
    const clean = rows.map((r) => r.trim()).filter(Boolean)
    update({ ...job, team: clean.length > 0 ? clean : [DEFAULT_TEAM_PLACEHOLDER] })
  }

  const addTeamRow = (prefill = '') => {
    if (prefill) {
      const emptyIdx = teamInputs.findIndex((r) => r.trim() === '')
      if (emptyIdx !== -1) {
        const next = teamInputs.map((r, i) => (i === emptyIdx ? prefill : r))
        syncTeam(next)
        return
      }
      syncTeam([...teamInputs, prefill])
      return
    }
    setTeamInputs((prev) => [...prev, ''])
  }

  const updateTeamRow = (idx: number, val: string) => {
    const next = teamInputs.map((r, i) => (i === idx ? val : r))
    syncTeam(next)
  }

  const removeTeamRow = (idx: number) => {
    const next = teamInputs.filter((_, i) => i !== idx)
    syncTeam(next.length > 0 ? next : [''])
  }

  const syncExtraSups = (rows: string[]) => {
    setExtraSupInputs(rows)
    const clean = rows.map((r) => r.trim()).filter(Boolean)
    update({ ...job, extraSupervisors: clean })
  }

  const addExtraSupRow = () => {
    setExtraSupInputs((prev) => [...prev, ''])
  }

  const updateExtraSupRow = (idx: number, val: string) => {
    const next = extraSupInputs.map((r, i) => (i === idx ? val : r))
    syncExtraSups(next)
  }

  const removeExtraSupRow = (idx: number) => {
    syncExtraSups(extraSupInputs.filter((_, i) => i !== idx))
  }

  const workerInTeam =
    !!worker?.name &&
    teamInputs.some((m) => m.trim().toLowerCase() === worker.name.trim().toLowerCase())

  // --- Dokumen handlers ---
  const openAddDoc = () => {
    setNewDocName('')
    setNewDocFile(null)
    setNewDocErr('')
    setDocModal(true)
  }

  const saveNewDoc = () => {
    const cleanName = newDocName.trim()
    if (!cleanName) {
      setNewDocErr('Nama dokumen wajib diisi atau dipilih.')
      return
    }
    const item: DocItem = {
      id: 'doc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      name: cleanName,
      file: newDocFile,
      ts: newDocFile ? fmtTs() : null,
    }
    update({ ...job, docs: [...docsList, item] })
    setDocModal(false)
    flash('Dokumen berhasil ditambahkan.')
  }

  const updateDoc = (idx: number, patch: Partial<DocItem>) =>
    update({
      ...job,
      docs: docsList.map((d, i) => (i === idx ? { ...d, ...patch } : d)),
    })

  const removeDoc = (idx: number) =>
    update({
      ...job,
      docs: docsList.filter((_, i) => i !== idx),
    })

  // --- Dokumentasi Foto handlers ---
  const openAddPhoto = () => {
    setNewActivity(null)
    setNewPhotoTitle('')
    setNewPhotoFile(null)
    setNewPhotoErr('')
    setPhotoModal(true)
  }

  const handlePickActivity = (act: SelectedActivity | null) => {
    setNewActivity(act)
    if (act) {
      setNewPhotoTitle(act.nama)
    }
  }

  const saveNewPhoto = () => {
    const cleanTitle = newPhotoTitle.trim() || newActivity?.nama || ''
    if (!cleanTitle) {
      setNewPhotoErr('Pilih jenis kegiatan atau isi keterangan dokumentasi.')
      return
    }
    const item: PhotoDocItem = {
      id: 'pic-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      activityNo: newActivity?.id,
      seksi: newActivity?.seksi,
      title: cleanTitle,
      subItem: newActivity?.subItem ?? null,
      file: newPhotoFile,
      ts: newPhotoFile ? fmtTs() : null,
      value: '',
      unit: '',
    }
    update({ ...job, photoItems: [...photoList, item] })
    setPhotoModal(false)
    flash('Dokumentasi foto berhasil ditambahkan.')
  }

  const updatePhoto = (id: string, patch: Partial<PhotoDocItem>) =>
    update({
      ...job,
      photoItems: photoList.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    })

  const removePhoto = (id: string) =>
    update({
      ...job,
      photoItems: photoList.filter((p) => p.id !== id),
    })

  const send = () => {
    setSending(true)
    setTimeout(() => {
      setSending(false)
      setConfirm(false)
      setDone(true)
      onSubmit({
        ...job,
        docs: docsList,
        photoItems: photoList,
        status: 'Menunggu Verifikasi',
        submittedAt: fmtTs(),
      })
    }, 600)
  }

  if (done) {
    return (
      <div className="pln-command-bg relative grid min-h-screen place-items-center p-4">
        <div className="pln-grid-overlay absolute inset-0" />
        <Card className="fade-up relative z-10 w-full max-w-md overflow-hidden py-10 text-center shadow-2xl">
          <div className="mx-auto grid size-20 place-items-center rounded-2xl bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200">
            <CheckCircle2 className="size-11" />
          </div>
          <span className="mt-5 inline-block rounded-md bg-slate-100 px-2.5 py-0.5 font-mono text-xs font-bold text-pln-navy">
            #{job.id}
          </span>
          <h1 className="mt-2 text-2xl font-extrabold tracking-tight text-pln-navy">
            Selesai! Data Telah Terkirim ke Admin
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Laporan <span className="font-bold text-pln-navy">“{job.title}”</span> kini berstatus{' '}
            <span className="font-bold text-pln">Menunggu Verifikasi</span>.
          </p>
          <Button variant="navy" size="lg" className="mt-6 w-full" onClick={onBack}>
            Kembali ke Dashboard
          </Button>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen pb-32 sm:pb-24">
      {/* Dark PLN Workspace Header */}
      <header className="pln-login-canvas sticky top-0 z-30 overflow-hidden text-white shadow-[0_8px_28px_rgba(2,12,24,0.34)]">
        <PlnEnergyBackdrop variant="navbar" />
        <div className="relative z-10 mx-auto max-w-7xl px-4 py-3.5 sm:px-6">
          <div className="flex items-start gap-3">
            <button
              onClick={onBack}
              aria-label="Kembali"
              className="grid size-10 shrink-0 place-items-center rounded-xl border border-white/15 bg-white/10 text-white transition hover:bg-white/20"
            >
              <ArrowLeft className="size-5" />
            </button>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="rounded bg-pln-yellow px-1.5 py-0.5 font-mono text-[11px] font-extrabold text-pln-navy">
                  #{job.id}
                </span>
                {job.workType && (
                  <span className="inline-flex items-center gap-1 rounded bg-white/15 px-2 py-0.5 text-[11px] font-bold text-cyan-100">
                    <Briefcase className="size-3 text-pln-yellow" />
                    {job.workType}
                  </span>
                )}
                <h1 className="truncate text-base font-extrabold tracking-tight text-white sm:text-lg">
                  {job.title}
                </h1>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1.5">
                <span className="flex items-center gap-1.5 text-xs font-medium text-cyan-200/85">
                  <CalendarDays className="size-3.5 text-pln-yellow" />
                  {fmtDateTime(job.date, job.time)}
                </span>
                <Badge status={job.status} />
              </div>
            </div>
            <LiveClock tone="dark" className="hidden shrink-0 sm:flex" />
          </div>

          <div className="mt-3 flex items-center gap-3 rounded-xl bg-white/8 px-3 py-2 ring-1 ring-white/10">
            <span className="hidden text-[11px] font-bold uppercase tracking-wider text-cyan-200 sm:inline">
              Ringkasan
            </span>
            <ProgressBar value={c.pct} inverted className="flex-1" />
            <span className="whitespace-nowrap font-mono text-xs font-bold text-cyan-100">
              {c.docs} dok · {c.photos} foto
            </span>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
        {verified && (
          <div className="flex items-center gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-bold text-emerald-800">
            <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-emerald-600 text-white">
              <CheckCircle2 className="size-4" />
            </span>
            Laporan sudah diverifikasi admin. Anda tetap dapat menambahkan dokumen atau dokumentasi foto bila diperlukan.
          </div>
        )}

        {/* Tim Pelaksana & Tim Pengawas */}
        <Card className="!p-0 overflow-hidden">
          <button
            type="button"
            onClick={() => setTeamOpen((v) => !v)}
            className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left transition hover:bg-slate-50/80"
          >
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-xl bg-pln-navy text-pln-yellow">
                <Users className="size-4" />
              </span>
              <div>
                <h2 className="text-sm font-extrabold text-pln-navy sm:text-base">
                  Tim Pelaksana & Tim Pengawas
                </h2>
                <p className="text-xs text-slate-500">
                  Isi personel pelaksana dan pengawas yang bertugas pada pekerjaan ini.
                </p>
              </div>
            </div>
            <span className="grid size-8 place-items-center rounded-lg bg-slate-100 text-slate-500">
              {teamOpen ? <ChevronUp className="size-4" /> : <ChevronDown className="size-4" />}
            </span>
          </button>

          {teamOpen && (
            <div className="grid gap-5 border-t border-slate-100 p-5 lg:grid-cols-2">
              {/* Kolom Kiri: Tim Pelaksana */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-pln-dark">
                    <Users className="size-4 text-pln" /> Tim Pelaksana
                  </p>
                  {worker?.name && !workerInTeam && (
                    <button
                      type="button"
                      onClick={() => addTeamRow(worker.name)}
                      className="inline-flex items-center gap-1 rounded-lg bg-cyan-50 px-2.5 py-1 text-[11px] font-bold text-pln-dark ring-1 ring-pln/25 transition hover:bg-pln hover:text-white"
                    >
                      <UserPlus className="size-3.5" />
                      Masukkan Nama Saya ({worker.name})
                    </button>
                  )}
                </div>

                <div className="space-y-2">
                  {teamInputs.map((member, idx) => (
                    <div key={idx} className="flex items-center gap-2">
                      <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-white font-mono text-xs font-extrabold text-pln-navy ring-1 ring-slate-200">
                        {String(idx + 1).padStart(2, '0')}
                      </span>
                      <Input
                        value={member}
                        onChange={(e) => updateTeamRow(idx, e.target.value)}
                        placeholder={`Nama pelaksana ${idx + 1}...`}
                        className="!min-h-10 bg-white"
                      />
                      <button
                        type="button"
                        disabled={teamInputs.length === 1 && member.trim() === ''}
                        onClick={() => removeTeamRow(idx)}
                        aria-label={`Hapus pelaksana ${idx + 1}`}
                        className="grid size-10 shrink-0 place-items-center rounded-xl text-pln-red transition hover:bg-rose-50 disabled:opacity-30 disabled:hover:bg-transparent"
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  ))}
                </div>

                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  onClick={() => addTeamRow()}
                  className="!min-h-10 w-full sm:w-auto"
                >
                  <Plus className="size-4" />
                  Tambah Pelaksana
                </Button>
              </div>

              {/* Kolom Kanan: Tim Pengawas */}
              <div className="space-y-3 rounded-2xl border border-slate-200/80 bg-slate-50/70 p-4">
                <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-pln-dark">
                  <Shield className="size-4 text-pln" /> Tim Pengawas
                </p>

                <div className="grid gap-2.5 sm:grid-cols-3">
                  <Field label="PP (Pekerjaan)">
                    <Input
                      value={job.pp === '-' ? '' : job.pp}
                      onChange={(e) => update({ ...job, pp: e.target.value || '-' })}
                      onBlur={(e) => update({ ...job, pp: e.target.value.trim() || '-' })}
                      placeholder="Nama PP"
                      className="!min-h-10 bg-white"
                    />
                  </Field>
                  <Field label="PK3 (K3)">
                    <Input
                      value={job.pk3 === '-' ? '' : job.pk3}
                      onChange={(e) => update({ ...job, pk3: e.target.value || '-' })}
                      onBlur={(e) => update({ ...job, pk3: e.target.value.trim() || '-' })}
                      placeholder="Nama PK3"
                      className="!min-h-10 bg-white"
                    />
                  </Field>
                  <Field label="PM (Manuver)">
                    <Input
                      value={job.pm === '-' ? '' : job.pm}
                      onChange={(e) => update({ ...job, pm: e.target.value || '-' })}
                      onBlur={(e) => update({ ...job, pm: e.target.value.trim() || '-' })}
                      placeholder="Nama PM"
                      className="!min-h-10 bg-white"
                    />
                  </Field>
                </div>

                {extraSupInputs.length > 0 && (
                  <div className="space-y-2 pt-1">
                    {extraSupInputs.map((sup, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <span className="grid h-10 shrink-0 place-items-center rounded-xl bg-amber-50 px-2.5 font-mono text-[11px] font-extrabold text-amber-800 ring-1 ring-amber-200">
                          PGW {idx + 1}
                        </span>
                        <Input
                          value={sup}
                          onChange={(e) => updateExtraSupRow(idx, e.target.value)}
                          placeholder={`Nama pengawas tambahan ${idx + 1}...`}
                          className="!min-h-10 bg-white"
                        />
                        <button
                          type="button"
                          onClick={() => removeExtraSupRow(idx)}
                          aria-label={`Hapus pengawas ${idx + 1}`}
                          className="grid size-10 shrink-0 place-items-center rounded-xl text-pln-red transition hover:bg-rose-50"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                <Button
                  type="button"
                  variant="accent"
                  size="sm"
                  onClick={addExtraSupRow}
                  className="!min-h-10 w-full sm:w-auto"
                >
                  <Plus className="size-4" />
                  Tambah Pengawas
                </Button>
              </div>
            </div>
          )}
        </Card>

        <Tabs
          value={tab}
          onChange={setTab}
          tabs={[
            {
              id: 'A',
              label: 'A. Dokumen Pekerjaan',
              badge: `${c.docs}`,
              done: c.docs > 0 && c.docs === docsList.length,
            },
            {
              id: 'B',
              label: 'B. Dokumentasi Foto',
              badge: `${c.photos}`,
              done: c.photos > 0 && c.photos === photoList.length,
            },
            {
              id: 'C',
              label: 'C. Checklist Pengawas',
              badge: `${job.checklist.filter(Boolean).length}/${CHECKLIST_ITEMS.length}`,
              done: job.checklist.every(Boolean),
            },
          ]}
        />

        {tab === 'C' ? (
          <Card className="!p-5 sm:!p-6">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="pln-section-heading text-lg font-extrabold text-pln-navy">
                  Checklist Kesesuaian oleh Pengawas
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                  Hanya dapat diisi oleh Pengawas setelah laporan diperiksa. Tampilan ini hanya-baca.
                </p>
              </div>
              <span className="inline-flex items-center gap-1.5 rounded-xl bg-slate-100 px-3 py-1.5 font-mono text-xs font-bold text-pln-navy">
                <ListChecks className="size-4 text-pln" />
                {job.checklist.filter(Boolean).length} / {CHECKLIST_ITEMS.length} Sesuai
              </span>
            </div>

            <ul className="mt-4 space-y-2.5">
              {CHECKLIST_ITEMS.map((t, i) => {
                const ok = job.checklist[i]
                return (
                  <li
                    key={i}
                    className={`flex items-center justify-between gap-3 rounded-xl border p-3.5 ${
                      ok
                        ? 'border-emerald-200 bg-emerald-50/70 text-emerald-950'
                        : 'border-slate-200/80 bg-slate-50/70 text-slate-600'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span
                        className={`mt-0.5 grid size-6 shrink-0 place-items-center rounded-md font-mono text-[11px] font-bold ${
                          ok
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white text-slate-500 ring-1 ring-slate-200'
                        }`}
                      >
                        {String(i + 1).padStart(2, '0')}
                      </span>
                      <span className="text-sm font-semibold">{t}</span>
                    </div>
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-bold ${
                        ok
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-slate-400 ring-1 ring-slate-200'
                      }`}
                    >
                      {ok ? <CheckCircle2 className="size-3.5" /> : <Circle className="size-3.5" />}
                      {ok ? 'Sesuai' : 'Belum'}
                    </span>
                  </li>
                )
              })}
            </ul>

            <p className="mt-4 flex items-center gap-1.5 text-xs font-medium text-slate-500">
              <Clock className="size-3.5 text-pln" />
              {job.checkedAt
                ? `Terakhir diperiksa: ${job.checkedAt}`
                : 'Belum diperiksa oleh Pengawas.'}
            </p>
          </Card>
        ) : tab === 'A' ? (
          <div className="space-y-4">
            <div>
              <h2 className="pln-section-heading text-base font-extrabold text-pln-navy sm:text-lg">
                Daftar Dokumen Pekerjaan
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Tambahkan dokumen yang diperlukan untuk pekerjaan ini.
              </p>
            </div>

            {docsList.length === 0 ? (
              <EmptyState
                icon={<FileText className="size-7" />}
                title="Belum ada dokumen ditambahkan"
                text="Klik tombol Tambah Dokumen untuk mengunggah berkas pekerjaan seperti JSA, WP, DP3, atau SOP."
              />
            ) : (
              <div className="grid gap-4 lg:grid-cols-2">
                {docsList.map((d, i) => {
                  const uploaded = !!d.file
                  return (
                    <Card
                      key={d.id ?? i}
                      className={`!p-4 border-l-4 transition ${
                        uploaded ? 'border-l-emerald-500' : 'border-l-slate-300'
                      }`}
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`grid size-9 shrink-0 place-items-center rounded-xl font-mono text-xs font-extrabold ${
                            uploaded ? 'bg-emerald-600 text-white' : 'bg-pln-navy text-pln-yellow'
                          }`}
                        >
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        <Input
                          value={d.name}
                          onChange={(e) => updateDoc(i, { name: e.target.value })}
                          aria-label={`Nama dokumen ${i + 1}`}
                          className="!min-h-10 !font-bold"
                        />
                        <span
                          className={`shrink-0 rounded-lg px-2 py-1 text-[11px] font-bold ${
                            uploaded
                              ? 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200'
                              : 'bg-slate-100 text-slate-500'
                          }`}
                        >
                          {uploaded ? 'Terunggah' : 'Kosong'}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeDoc(i)}
                          aria-label="Hapus dokumen"
                          className="grid size-9 shrink-0 place-items-center rounded-xl text-pln-red transition hover:bg-rose-50"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>

                      <div className="mt-3">
                        <UploadSlot
                          file={d.file}
                          onChange={(f) => updateDoc(i, { file: f, ts: f ? fmtTs() : null })}
                        />
                        {d.ts && d.file && (
                          <p className="mt-1.5 flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                            <Clock className="size-3.5 text-pln" />
                            Diunggah {d.ts}
                          </p>
                        )}
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}

            <div className="flex justify-center pt-1">
              <Button variant="accent" size="lg" onClick={openAddDoc}>
                <Plus className="size-5" />
                Tambah Dokumen
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <h2 className="pln-section-heading text-base font-extrabold text-pln-navy sm:text-lg">
                Daftar Dokumentasi Foto
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Tambahkan foto dokumentasi kegiatan pemeliharaan lapangan.
              </p>
            </div>

            {photoList.length === 0 ? (
              <EmptyState
                icon={<Camera className="size-7" />}
                title="Belum ada dokumentasi foto"
                text="Klik tombol Tambah Dokumentasi untuk memilih kegiatan dan mengunggah foto dokumentasi lapangan."
              />
            ) : (
              <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
                {photoList.map((item, idx) => {
                  const uploaded = !!item.file
                  return (
                    <Card key={item.id} className="!p-0 overflow-hidden">
                      <div
                        className={`flex items-start justify-between gap-2 border-b px-4 py-3 ${
                          uploaded
                            ? 'border-emerald-200/70 bg-emerald-50/40'
                            : 'border-slate-100 bg-slate-50/80'
                        }`}
                      >
                        <div className="flex min-w-0 items-start gap-2.5">
                          <span
                            className={`grid size-8 shrink-0 place-items-center rounded-lg font-mono text-xs font-extrabold ${
                              uploaded
                                ? 'bg-emerald-600 text-white'
                                : 'bg-pln-navy text-pln-yellow'
                            }`}
                          >
                            {String(item.activityNo ?? idx + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0">
                            {(item.seksi || item.subItem) && (
                              <div className="mb-1 flex flex-wrap items-center gap-1">
                                {item.seksi && (
                                  <span className="rounded bg-cyan-50 px-1.5 py-0.5 text-[10px] font-bold text-pln-dark">
                                    {item.seksi}
                                  </span>
                                )}
                                {item.subItem && (
                                  <span className="rounded bg-pln-navy px-1.5 py-0.5 font-mono text-[10px] font-bold text-pln-yellow">
                                    {item.subItem}
                                  </span>
                                )}
                              </div>
                            )}
                            <p className="text-sm font-bold leading-snug text-pln-navy">
                              {item.title}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => removePhoto(item.id)}
                          aria-label="Hapus dokumentasi"
                          className="grid size-8 shrink-0 place-items-center rounded-lg text-pln-red transition hover:bg-rose-50"
                        >
                          <Trash2 className="size-4" />
                        </button>
                      </div>

                      <div className="space-y-2.5 p-4">
                        <UploadSlot
                          kind="image"
                          file={item.file}
                          onChange={(f) =>
                            updatePhoto(item.id, { file: f, ts: f ? fmtTs() : null })
                          }
                        />
                        {item.ts && item.file && (
                          <p className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
                            <Clock className="size-3.5 text-pln" />
                            Diunggah {item.ts}
                          </p>
                        )}
                      </div>
                    </Card>
                  )
                })}
              </div>
            )}

            <div className="flex justify-center pt-1">
              <Button variant="accent" size="lg" onClick={openAddPhoto}>
                <Plus className="size-5" />
                Tambah Dokumentasi
              </Button>
            </div>
          </div>
        )}
      </main>

      {/* Floating Bottom Action Dock */}
      <footer className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/90 bg-white/95 shadow-[0_-8px_30px_rgba(9,35,54,0.08)] backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl flex-col gap-2.5 px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div className="hidden items-center gap-3 md:flex">
            <span className="grid size-9 place-items-center rounded-xl bg-pln-navy font-mono text-xs font-extrabold text-pln-yellow">
              {c.done}
            </span>
            <div className="leading-tight">
              <p className="text-xs font-extrabold text-pln-navy">
                {c.docs} Dokumen · {c.photos} Dokumentasi Foto
              </p>
              <p className="text-[11px] text-slate-500">
                {c.done === 0
                  ? 'Tambahkan dokumen atau dokumentasi foto terlebih dahulu'
                  : 'Data tersimpan otomatis dan siap dikirim ke Pengawas'}
              </p>
            </div>
          </div>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-end">
            <Button
              variant="secondary"
              size="lg"
              onClick={() => flash('Draft berhasil disimpan.')}
            >
              <Save className="size-4" />
              Simpan Draft
            </Button>
            <Button variant="accent" size="lg" onClick={() => setConfirm(true)}>
              <Send className="size-4" />
              Simpan & Kirim Laporan Pekerjaan
            </Button>
          </div>
        </div>
      </footer>

      {toast && (
        <div className="fade-up fixed bottom-36 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-2xl bg-pln-navy px-4 py-3 text-sm font-bold text-white shadow-2xl ring-1 ring-white/15 sm:bottom-24">
          <CheckCircle2 className="size-4 text-pln-yellow" />
          {toast}
        </div>
      )}

      {/* Modal Tambah Dokumen */}
      <Modal
        open={docModal}
        onClose={() => setDocModal(false)}
        wide
        title="Tambah Dokumen Pekerjaan"
        subtitle="Pilih nama dokumen atau ketik manual, lalu unggah berkasnya"
        footer={
          <>
            <Button variant="ghost" onClick={() => setDocModal(false)}>
              Batal
            </Button>
            <Button variant="accent" onClick={saveNewDoc}>
              <Plus className="size-4" />
              Simpan Dokumen
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
              Pilih Cepat Jenis Dokumen
            </p>
            <div className="flex flex-wrap gap-1.5">
              {DOC_NAMES.map((preset) => {
                const active = newDocName === preset
                return (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => {
                      setNewDocName(preset)
                      setNewDocErr('')
                    }}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-bold transition ${
                      active
                        ? 'border-pln bg-pln-navy text-white'
                        : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-pln-light hover:bg-cyan-50/50'
                    }`}
                  >
                    {preset}
                  </button>
                )
              })}
            </div>
          </div>

          <Field label="Nama Dokumen *" error={newDocErr}>
            <Input
              value={newDocName}
              onChange={(e) => {
                setNewDocName(e.target.value)
                setNewDocErr('')
              }}
              invalid={!!newDocErr}
              placeholder="Contoh: JSA, Work Permit, DP3, dll."
            />
          </Field>

          <div>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Unggah Berkas Dokumen
            </span>
            <UploadSlot kind="file" file={newDocFile} onChange={setNewDocFile} />
          </div>
        </div>
      </Modal>

      {/* Modal Tambah Dokumentasi Foto */}
      <Modal
        open={photoModal}
        onClose={() => setPhotoModal(false)}
        wide
        title="Tambah Dokumentasi Foto"
        subtitle="Pilih kegiatan dari daftar atau ketik keterangan manual, lalu unggah foto"
        footer={
          <>
            <Button variant="ghost" onClick={() => setPhotoModal(false)}>
              Batal
            </Button>
            <Button variant="accent" onClick={saveNewPhoto}>
              <Plus className="size-4" />
              Simpan Dokumentasi
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <div>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Pilih Jenis Pekerjaan / Kegiatan
            </span>
            <ActivityPicker
              value={newActivity}
              onChange={(act) => {
                handlePickActivity(act)
                setNewPhotoErr('')
              }}
              completedNos={completedActivityNos}
              placeholder="Pilih Jenis Pekerjaan (opsional)…"
            />
          </div>

          <Field label="Keterangan Dokumentasi *" error={newPhotoErr}>
            <Input
              value={newPhotoTitle}
              onChange={(e) => {
                setNewPhotoTitle(e.target.value)
                setNewPhotoErr('')
              }}
              invalid={!!newPhotoErr}
              placeholder="Contoh: Pemasangan grounding sisi incoming"
            />
          </Field>

          <div>
            <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
              Unggah Foto Dokumentasi
            </span>
            <UploadSlot kind="image" file={newPhotoFile} onChange={setNewPhotoFile} />
          </div>
        </div>
      </Modal>

      {/* Modal Konfirmasi Kirim Laporan */}
      <Modal
        open={confirm}
        onClose={() => !sending && setConfirm(false)}
        title="Kirim Laporan ke Admin?"
        subtitle="Status akan berubah menjadi Menunggu Verifikasi"
        footer={
          <>
            <Button variant="ghost" disabled={sending} onClick={() => setConfirm(false)}>
              Periksa Lagi
            </Button>
            <Button loading={sending} variant={c.done === 0 ? 'accent' : 'primary'} onClick={send}>
              <Send className="size-4" />
              {c.done === 0 ? 'Tetap Kirim' : 'Ya, Kirim Laporan'}
            </Button>
          </>
        }
      >
        {c.done > 0 ? (
          <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-emerald-900">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-emerald-600" />
            <p className="text-sm leading-relaxed">
              Terdapat <b className="font-mono">{c.docs} dokumen</b> dan{' '}
              <b className="font-mono">{c.photos} dokumentasi foto</b> yang terunggah. Laporan akan
              dikirim dengan status <b>Menunggu Verifikasi</b>.
            </p>
          </div>
        ) : (
          <div className="flex gap-3 rounded-2xl border border-amber-300/80 bg-amber-50 p-3.5 text-amber-950">
            <AlertTriangle className="mt-0.5 size-5 shrink-0 text-amber-600" />
            <p className="text-sm">
              Belum ada dokumen maupun dokumentasi foto yang diunggah. Anda tetap dapat mengirim
              laporan ini atau kembali untuk menambahkan berkas terlebih dahulu.
            </p>
          </div>
        )}
      </Modal>
    </div>
  )
}
