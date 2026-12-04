import { useCallback, useEffect, useRef, useState } from 'react'
import { SEED_JOBS, SEED_WORKERS, type Job, type Role, type WorkerAccount } from './data'
import {
  apiAdminLogout,
  apiBulkSaveJobs,
  apiCreateJob,
  apiDeleteJobs,
  apiListJobs,
  apiListWorkers,
  apiSaveJob,
  apiSeedJobs,
} from './api'
import Login from './screens/Login'
import Worker from './screens/Worker'
import InputQC from './screens/InputQC'
import Admin from './screens/Admin'
import Report from './screens/Report'

type Screen = 'login' | 'worker' | 'input' | 'admin' | 'report'

const SYNC_CHANNEL = 'pln_qc_jobs_sync'

export default function App() {
  const [screen, setScreen] = useState<Screen>('login')
  const [jobs, setJobs] = useState<Job[]>(() => SEED_JOBS())
  const [workers, setWorkers] = useState<WorkerAccount[]>([])
  const [activeWorker, setActiveWorker] = useState<WorkerAccount>(SEED_WORKERS[0])
  const [adminToken, setAdminToken] = useState('')
  const [cur, setCur] = useState<string | null>(null)
  const channelRef = useRef<BroadcastChannel | null>(null)
  const savingRef = useRef(0)

  const notifyOtherTabs = useCallback(() => {
    try {
      channelRef.current?.postMessage('updated')
    } catch {
      // abaikan
    }
  }, [])

  /** Ambil daftar pekerjaan terbaru dari database PHP */
  const syncJobsFromServer = useCallback(async () => {
    if (savingRef.current > 0) return
    const res = await apiListJobs()
    if (!res.ok) return

    if (!res.initialized) {
      const initial = SEED_JOBS()
      await apiSeedJobs(initial)
      const after = await apiListJobs()
      if (after.ok && after.jobs) setJobs(after.jobs)
      return
    }
    if (res.jobs) setJobs(res.jobs)
  }, [])

  // Muat dari PHP saat pertama kali dibuka + dengar BroadcastChannel antar-tab
  useEffect(() => {
    void syncJobsFromServer()

    if (typeof BroadcastChannel !== 'undefined') {
      const ch = new BroadcastChannel(SYNC_CHANNEL)
      channelRef.current = ch
      ch.onmessage = () => {
        void syncJobsFromServer()
      }
      return () => {
        ch.close()
        channelRef.current = null
      }
    }
  }, [syncJobsFromServer])

  // Sinkronisasi otomatis: saat ganti screen, saat tab difokuskan, dan polling tiap 3 detik
  useEffect(() => {
    if (screen === 'input') return
    void syncJobsFromServer()

    const onVisible = () => {
      if (document.visibilityState === 'visible') void syncJobsFromServer()
    }
    const onFocus = () => void syncJobsFromServer()
    window.addEventListener('focus', onFocus)
    document.addEventListener('visibilitychange', onVisible)

    const timer =
      screen === 'worker' || screen === 'admin'
        ? window.setInterval(() => void syncJobsFromServer(), 3000)
        : 0

    return () => {
      window.removeEventListener('focus', onFocus)
      document.removeEventListener('visibilitychange', onVisible)
      if (timer) window.clearInterval(timer)
    }
  }, [screen, syncJobsFromServer])

  // Pengawas: muat daftar akun pelaksana dari database PHP (butuh token)
  useEffect(() => {
    if (screen !== 'admin' || !adminToken) return
    void apiListWorkers(adminToken).then((res) => {
      if (res.ok && res.workers) setWorkers(res.workers)
    })
  }, [screen, adminToken])

  const job = jobs.find((j) => j.id === cur)

  const addJob = (newJob: Job) => {
    setJobs((p) => [newJob, ...p])
    savingRef.current++
    void apiCreateJob(newJob, adminToken).finally(() => {
      savingRef.current = Math.max(0, savingRef.current - 1)
      notifyOtherTabs()
    })
  }

  const save = (updated: Job) => {
    setJobs((p) => p.map((x) => (x.id === updated.id ? updated : x)))
    savingRef.current++
    void apiSaveJob(updated).finally(() => {
      savingRef.current = Math.max(0, savingRef.current - 1)
      notifyOtherTabs()
    })
  }

  const bulkChange = (updater: (prev: Job[]) => Job[]) => {
    setJobs((prev) => {
      const next = updater(prev)
      savingRef.current++
      void apiBulkSaveJobs(next, adminToken).finally(() => {
        savingRef.current = Math.max(0, savingRef.current - 1)
        notifyOtherTabs()
      })
      return next
    })
  }

  const deleteJobs = (ids: string[]) => {
    const idSet = new Set(ids)
    setJobs((prev) => prev.filter((j) => !idSet.has(j.id)))
    savingRef.current++
    void apiDeleteJobs(ids, adminToken).finally(() => {
      savingRef.current = Math.max(0, savingRef.current - 1)
      notifyOtherTabs()
    })
  }

  const go = (s: Screen, id?: string) => {
    if (id !== undefined) setCur(id)
    setScreen(s)
    window.scrollTo(0, 0)
  }

  const logout = () => {
    if (adminToken) void apiAdminLogout(adminToken)
    setAdminToken('')
    setCur(null)
    go('login')
  }

  const handleLogin = (r: Role, worker?: WorkerAccount, token?: string) => {
    if (r === 'pekerja' && worker) setActiveWorker(worker)
    if (r === 'admin' && token) setAdminToken(token)
    go(r === 'admin' ? 'admin' : 'worker')
  }

  if (screen === 'worker') {
    return (
      <Worker
        jobs={jobs}
        worker={activeWorker}
        onRefresh={syncJobsFromServer}
        onLogout={logout}
        onOpen={(id) => go('input', id)}
      />
    )
  }
  if (screen === 'input' && job) {
    return (
      <InputQC
        job={job}
        worker={activeWorker}
        onChange={save}
        onBack={() => go('worker')}
        onSubmit={save}
      />
    )
  }
  if (screen === 'admin') {
    return (
      <Admin
        jobs={jobs}
        workers={workers}
        onAdd={addJob}
        onChange={save}
        onBulkChange={bulkChange}
        onDelete={deleteJobs}
        onLogout={logout}
        onOpen={(id) => go('report', id)}
      />
    )
  }
  if (screen === 'report' && job) {
    return (
      <Report
        job={job}
        token={adminToken}
        onBack={() => go('admin')}
        onChange={save}
        onVerify={() => save({ ...job, status: 'Terverifikasi', adminChecked: true })}
      />
    )
  }
  return <Login onLogin={handleLogin} />
}
