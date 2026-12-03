import { useEffect, useMemo, useState } from 'react'
import { Plus } from 'lucide-react'
import ActivityPicker from './ActivityPicker'
import { Button, Field, Input, Modal, UploadSlot } from './ui'
import {
  DOC_NAMES,
  draftStatus,
  fmtTs,
  getJobDocs,
  getJobPhotoItems,
  type DocItem,
  type FileInfo,
  type Job,
  type PhotoDocItem,
  type SelectedActivity,
} from '../data'

function withUpdatedJobStatus(job: Job): Job {
  if (job.status === 'Menunggu Verifikasi' || job.status === 'Terverifikasi') return job
  return { ...job, status: draftStatus(job) }
}

export function AddDocModal({
  open,
  onClose,
  jobs,
  fixedJob,
  onSave,
}: {
  open: boolean
  onClose: () => void
  jobs?: Job[]
  fixedJob?: Job
  onSave: (updatedJob: Job, docName: string) => void
}) {
  const selectableJobs = useMemo(() => (fixedJob ? [fixedJob] : jobs ?? []), [fixedJob, jobs])
  const [selectedJobId, setSelectedJobId] = useState('')
  const [name, setName] = useState('')
  const [file, setFile] = useState<FileInfo | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!open) return
    setSelectedJobId(fixedJob?.id ?? selectableJobs[0]?.id ?? '')
    setName('')
    setFile(null)
    setErr('')
  }, [open, fixedJob, selectableJobs])

  const targetJob = fixedJob ?? selectableJobs.find((j) => j.id === selectedJobId)

  const submit = () => {
    if (!targetJob) {
      setErr('Pilih item pekerjaan terlebih dahulu.')
      return
    }
    const cleanName = name.trim()
    if (!cleanName) {
      setErr('Nama dokumen wajib diisi atau dipilih.')
      return
    }
    const docsList = getJobDocs(targetJob)
    const item: DocItem = {
      id: 'doc-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      name: cleanName,
      file,
      ts: file ? fmtTs() : null,
    }
    const updated = withUpdatedJobStatus({
      ...targetJob,
      docs: [...docsList, item],
    })
    onSave(updated, cleanName)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title="Tambah Dokumen"
      subtitle="Pilih nama dokumen atau ketik manual, lalu unggah berkasnya"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button variant="accent" disabled={!targetJob} onClick={submit}>
            <Plus className="size-4" />
            Simpan Dokumen
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {!fixedJob && (
          <Field label="Pilih Item Pekerjaan *">
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-300/90 bg-white px-3 text-sm font-semibold text-pln-navy focus:border-pln focus:outline-none focus:ring-4 focus:ring-pln-light/20"
            >
              {selectableJobs.length === 0 ? (
                <option value="">Belum ada item pekerjaan</option>
              ) : (
                selectableJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    #{j.id} — {j.title}
                  </option>
                ))
              )}
            </select>
          </Field>
        )}

        <div>
          <p className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
            Pilih Cepat Jenis Dokumen
          </p>
          <div className="flex flex-wrap gap-1.5">
            {DOC_NAMES.map((preset) => {
              const active = name === preset
              return (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setName(preset)
                    setErr('')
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

        <Field label="Nama Dokumen *" error={err}>
          <Input
            value={name}
            onChange={(e) => {
              setName(e.target.value)
              setErr('')
            }}
            invalid={!!err}
            placeholder="Contoh: JSA, Work Permit, DP3, SOP Manuver UP2B"
          />
        </Field>

        <div>
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
            Unggah Berkas Dokumen
          </span>
          <UploadSlot kind="file" file={file} onChange={setFile} />
        </div>
      </div>
    </Modal>
  )
}

export function AddPhotoModal({
  open,
  onClose,
  jobs,
  fixedJob,
  onSave,
}: {
  open: boolean
  onClose: () => void
  jobs?: Job[]
  fixedJob?: Job
  onSave: (updatedJob: Job, photoTitle: string) => void
}) {
  const selectableJobs = useMemo(() => (fixedJob ? [fixedJob] : jobs ?? []), [fixedJob, jobs])
  const [selectedJobId, setSelectedJobId] = useState('')
  const [activity, setActivity] = useState<SelectedActivity | null>(null)
  const [title, setTitle] = useState('')
  const [file, setFile] = useState<FileInfo | null>(null)
  const [err, setErr] = useState('')

  useEffect(() => {
    if (!open) return
    setSelectedJobId(fixedJob?.id ?? selectableJobs[0]?.id ?? '')
    setActivity(null)
    setTitle('')
    setFile(null)
    setErr('')
  }, [open, fixedJob, selectableJobs])

  const targetJob = fixedJob ?? selectableJobs.find((j) => j.id === selectedJobId)

  const completedActivityNos = useMemo(() => {
    if (!targetJob) return new Set<number>()
    return new Set(
      getJobPhotoItems(targetJob)
        .filter((p) => p.file && p.activityNo !== undefined)
        .map((p) => p.activityNo as number),
    )
  }, [targetJob])

  const handlePickActivity = (act: SelectedActivity | null) => {
    setActivity(act)
    setErr('')
    if (act) {
      setTitle(act.nama)
    }
  }

  const submit = () => {
    if (!targetJob) {
      setErr('Pilih item pekerjaan terlebih dahulu.')
      return
    }
    const cleanTitle = title.trim() || activity?.nama || ''
    if (!cleanTitle) {
      setErr('Pilih jenis kegiatan atau isi keterangan dokumentasi.')
      return
    }
    const photoList = getJobPhotoItems(targetJob)
    const item: PhotoDocItem = {
      id: 'pic-' + Date.now() + '-' + Math.random().toString(36).slice(2, 6),
      activityNo: activity?.id,
      seksi: activity?.seksi,
      title: cleanTitle,
      subItem: activity?.subItem ?? null,
      file,
      ts: file ? fmtTs() : null,
      value: '',
      unit: '',
    }
    const updated = withUpdatedJobStatus({
      ...targetJob,
      photoItems: [...photoList, item],
    })
    onSave(updated, cleanTitle)
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title="Tambah Dokumentasi"
      subtitle="Pilih kegiatan pemeliharaan atau ketik keterangan manual, lalu unggah foto"
      footer={
        <>
          <Button variant="ghost" onClick={onClose}>
            Batal
          </Button>
          <Button variant="accent" disabled={!targetJob} onClick={submit}>
            <Plus className="size-4" />
            Simpan Dokumentasi
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        {!fixedJob && (
          <Field label="Pilih Item Pekerjaan *">
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="min-h-11 w-full rounded-xl border border-slate-300/90 bg-white px-3 text-sm font-semibold text-pln-navy focus:border-pln focus:outline-none focus:ring-4 focus:ring-pln-light/20"
            >
              {selectableJobs.length === 0 ? (
                <option value="">Belum ada item pekerjaan</option>
              ) : (
                selectableJobs.map((j) => (
                  <option key={j.id} value={j.id}>
                    #{j.id} — {j.title}
                  </option>
                ))
              )}
            </select>
          </Field>
        )}

        <div>
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
            Pilih Jenis Pekerjaan / Kegiatan
          </span>
          <ActivityPicker
            value={activity}
            onChange={handlePickActivity}
            completedNos={completedActivityNos}
            placeholder="Pilih Jenis Pekerjaan (opsional)…"
          />
        </div>

        <Field label="Keterangan Dokumentasi *" error={err}>
          <Input
            value={title}
            onChange={(e) => {
              setTitle(e.target.value)
              setErr('')
            }}
            invalid={!!err}
            placeholder="Contoh: Pemasangan grounding sisi incoming"
          />
        </Field>

        <div>
          <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
            Unggah Foto Dokumentasi
          </span>
          <UploadSlot kind="image" file={file} onChange={setFile} />
        </div>
      </div>
    </Modal>
  )
}
