import { useCallback, useEffect, useState } from 'react'
import { History, RefreshCw, CheckCircle2, XCircle, HardHat, ShieldCheck } from 'lucide-react'
import { Button, Card } from './ui'
import { apiAdminHistory, apiWorkerHistory, type AdminLoginRow, type WorkerLoginRow } from '../api'
import { fmtTs } from '../data'

export default function LoginHistoryPanel({ token }: { token: string }) {
  const [tab, setTab] = useState<'pelaksana' | 'pengawas'>('pelaksana')
  const [workerRows, setWorkerRows] = useState<WorkerLoginRow[]>([])
  const [adminRows, setAdminRows] = useState<AdminLoginRow[]>([])
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  const load = useCallback(async () => {
    setLoading(true)
    const [w, a] = await Promise.all([apiWorkerHistory(token), apiAdminHistory(token)])
    setLoading(false)
    if (!w.ok || !a.ok) {
      setError(w.message ?? a.message ?? 'Riwayat login tidak dapat dimuat dari database.')
      return
    }
    setWorkerRows(w.rows ?? [])
    setAdminRows(a.rows ?? [])
    setError('')
  }, [token])

  useEffect(() => {
    void load()
  }, [load])

  const rows = tab === 'pelaksana' ? workerRows : adminRows
  const waktu = (iso: string) => fmtTs(new Date(iso))

  const badge = (status: 'berhasil' | 'gagal') =>
    status === 'berhasil' ? (
      <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-emerald-700 ring-1 ring-emerald-200">
        <CheckCircle2 className="size-3" /> Berhasil
      </span>
    ) : (
      <span className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2 py-0.5 text-[11px] font-bold text-rose-700 ring-1 ring-rose-200">
        <XCircle className="size-3" /> Gagal
      </span>
    )

  return (
    <Card className="!p-0 overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/80 bg-slate-50/70 p-4 sm:p-5">
        <div>
          <h2 className="pln-section-heading text-lg font-extrabold text-pln-navy">
            <History className="size-5 text-pln" /> Riwayat Login
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Dari 2 database PHP terpisah: <span className="font-mono font-bold">pelaksana.sqlite</span>{' '}
            dan <span className="font-mono font-bold">pengawas.sqlite</span>.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['pelaksana', 'Pelaksana', HardHat, workerRows.length],
              ['pengawas', 'Pengawas', ShieldCheck, adminRows.length],
            ] as const
          ).map(([id, label, Icon, count]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                tab === id
                  ? 'bg-pln-navy text-white shadow-xs'
                  : 'border border-slate-200 bg-white text-slate-600 hover:border-pln-light hover:text-pln-navy'
              }`}
            >
              <Icon className="size-3.5" />
              {label}
              <span
                className={`rounded px-1.5 py-0.5 font-mono text-[10px] ${
                  tab === id ? 'bg-pln-yellow text-pln-navy' : 'bg-slate-100 text-slate-500'
                }`}
              >
                {count}
              </span>
            </button>
          ))}
          <Button variant="secondary" size="sm" loading={loading} onClick={() => void load()}>
            <RefreshCw className="size-3.5" /> Muat Ulang
          </Button>
        </div>
      </div>

      {error ? (
        <p className="p-6 text-sm font-semibold text-pln-red">{error}</p>
      ) : rows.length === 0 ? (
        <p className="p-8 text-center text-sm font-semibold text-slate-500">
          Belum ada riwayat login {tab === 'pelaksana' ? 'pelaksana' : 'pengawas'}.
        </p>
      ) : (
        <div className="max-h-96 overflow-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="px-4 py-3">Waktu</th>
                {tab === 'pelaksana' && <th className="px-4 py-3">Nama</th>}
                <th className="px-4 py-3">{tab === 'pelaksana' ? 'NIP' : 'Username'}</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Keterangan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {tab === 'pelaksana'
                ? workerRows.map((r) => (
                    <tr key={r.id} className="hover:bg-cyan-50/40">
                      <td className="min-w-48 px-4 py-2.5 text-xs text-slate-600">{waktu(r.waktu)}</td>
                      <td className="px-4 py-2.5 font-bold text-pln-navy">{r.nama || '-'}</td>
                      <td className="px-4 py-2.5 font-mono text-xs">{r.nip || '-'}</td>
                      <td className="px-4 py-2.5">{badge(r.status)}</td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">{r.keterangan}</td>
                    </tr>
                  ))
                : adminRows.map((r) => (
                    <tr key={r.id} className="hover:bg-cyan-50/40">
                      <td className="min-w-48 px-4 py-2.5 text-xs text-slate-600">{waktu(r.waktu)}</td>
                      <td className="px-4 py-2.5 font-mono text-xs font-bold text-pln-navy">
                        {r.username || '-'}
                      </td>
                      <td className="px-4 py-2.5">{badge(r.status)}</td>
                      <td className="px-4 py-2.5 text-xs text-slate-600">{r.keterangan}</td>
                    </tr>
                  ))}
            </tbody>
          </table>
        </div>
      )}
    </Card>
  )
}
