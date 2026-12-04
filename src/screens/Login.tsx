import { useState } from 'react'
import {
  Eye,
  EyeOff,
  LogIn,
  IdCard,
  KeyRound,
  FileCheck2,
  Camera,
  CheckCircle2,
  UserPlus,
  User,
  ArrowLeft,
} from 'lucide-react'
import Clock from '../components/Clock'
import { Button, Field, Input, PlnLogo } from '../components/ui'
import type { Role, WorkerAccount } from '../data'
import { apiRegisterWorker, apiUnifiedLogin } from '../api'
import ultgSawanganBg from '../assets/ultg-sawangan-bg.jpg'

export default function Login({
  onLogin,
}: {
  onLogin: (r: Role, worker?: WorkerAccount, token?: string) => void
}) {
  const [mode, setMode] = useState<'login' | 'register'>('login')

  // Unified login states (Pekerja: Nama + NIP, Pengawas: Username + Password)
  const [identifier, setIdentifier] = useState('')
  const [secret, setSecret] = useState('')
  const [show, setShow] = useState(false)
  const [err, setErr] = useState<{ user?: string; pass?: string }>({})
  const [loading, setLoading] = useState(false)
  const [notice, setNotice] = useState('')

  // Register states (worker sign up: Name + NIP only)
  const [regName, setRegName] = useState('')
  const [regNip, setRegNip] = useState('')
  const [regErr, setRegErr] = useState<{ name?: string; nip?: string }>({})
  const [regLoading, setRegLoading] = useState(false)

  const submitLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setNotice('')
    const n: typeof err = {}
    const cleanId = identifier.trim()

    if (!cleanId) n.user = 'Nama lengkap atau username wajib diisi.'
    if (!secret.trim()) n.pass = 'NIP atau password wajib diisi.'
    if (Object.keys(n).length) {
      setErr(n)
      return
    }

    setErr({})
    setLoading(true)
    const res = await apiUnifiedLogin(cleanId, secret)
    if (!res.ok || !res.role) {
      setLoading(false)
      if (res.field === 'user' || res.field === 'name') {
        setErr({ user: res.message ?? 'Data akun tidak sesuai.' })
      } else {
        setErr({ pass: res.message ?? 'Nama/Username atau NIP/Password salah.' })
      }
      return
    }

    if (res.role === 'admin' && res.token) {
      onLogin('admin', undefined, res.token)
      return
    }
    if (res.role === 'pekerja' && res.worker) {
      onLogin('pekerja', res.worker)
      return
    }

    setLoading(false)
    setErr({ pass: 'Respons login tidak valid.' })
  }

  const submitRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    const n: typeof regErr = {}
    const cleanName = regName.trim()
    const cleanNip = regNip.trim().toUpperCase()

    if (!cleanName) n.name = 'Nama lengkap wajib diisi.'
    if (!cleanNip) {
      n.nip = 'NIP wajib diisi.'
    } else if (cleanNip.length < 4) {
      n.nip = 'NIP minimal 4 karakter.'
    }

    setRegErr(n)
    if (Object.keys(n).length) return

    setRegLoading(true)
    const res = await apiRegisterWorker(cleanNip, cleanName)
    setRegLoading(false)
    if (!res.ok) {
      if (res.field === 'name') setRegErr({ name: res.message })
      else setRegErr({ nip: res.message })
      return
    }

    setRegName('')
    setRegNip('')
    setRegErr({})
    setIdentifier(cleanName)
    setSecret(cleanNip)
    setErr({})
    setNotice(`Akun ${cleanName} (${cleanNip}) berhasil dibuat. Silakan klik Masuk.`)
    setMode('login')
  }

  const highlights = [
    {
      icon: FileCheck2,
      title: 'Dokumen Pekerjaan K3 & Manuver',
      desc: 'JSA, Work Permit, DP3, SOP UP2B tersusun rapi',
    },
    {
      icon: Camera,
      title: 'Upload Dokumentasi Foto',
      desc: 'Pembebasan, HAR, penormalan & parameter ukur',
    },
    {
      icon: CheckCircle2,
      title: 'Verifikasi & Laporan PDF',
      desc: 'Checklist kesesuaian langsung oleh Pengawas',
    },
  ]

  return (
    <div className="relative flex min-h-screen flex-col justify-between overflow-hidden bg-pln-navy px-4 py-5 sm:px-8 sm:py-7">
      {/* Full-Page ULTG Sawangan Photo Background */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src={ultgSawanganBg}
          alt=""
          className="h-full w-full scale-[1.03] object-cover object-center blur-[2px]"
        />
        <div className="absolute inset-0 bg-gradient-to-br from-[#041422]/80 via-[#07243b]/68 to-[#041524]/82" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,transparent_30%,rgba(3,14,24,0.52)_100%)]" />
      </div>

      {/* Top Floating Bar */}
      <header className="relative z-10 mx-auto flex w-full max-w-5xl items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <PlnLogo size={38} />
          <div className="leading-tight text-white">
            <p className="text-sm font-extrabold tracking-tight">PT PLN (Persero)</p>
            <p className="text-xs font-medium text-cyan-200/80">UPT MANADO · ULTG Sawangan</p>
          </div>
        </div>
        <Clock tone="dark" />
      </header>

      {/* Centered Floating Dual-Pane Card */}
      <main className="relative z-10 mx-auto my-6 w-full max-w-5xl">
        <div className="fade-up grid overflow-hidden rounded-3xl bg-white/98 shadow-[0_28px_80px_rgba(2,12,24,0.58)] ring-1 ring-white/20 backdrop-blur-md lg:grid-cols-[1.08fr_0.92fr]">
          {/* Left Pane: Simple Unified Login or Register Form */}
          {mode === 'login' ? (
            <form
              onSubmit={submitLogin}
              noValidate
              className="flex flex-col justify-center p-7 sm:p-10"
            >
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-pln-navy sm:text-[28px]">
                  Monitoring QC ULTG Sawangan
                </h1>
                <p className="mt-1.5 text-sm text-slate-500">
                  Masuk sebagai Pekerja atau Pengawas dalam satu portal.
                </p>
              </div>

              {notice && (
                <div className="fade-up mt-5 flex items-start gap-2.5 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-3 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-emerald-600" />
                  <span>{notice}</span>
                </div>
              )}

              <div className="mt-7 space-y-4">
                <Field label="Nama / Username" error={err.user}>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-slate-400" />
                    <Input
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      invalid={!!err.user}
                      placeholder="Nama pekerja atau username pengawas"
                      autoComplete="username"
                      className="pl-10"
                    />
                  </div>
                </Field>

                <Field label="NIP / Password" error={err.pass}>
                  <div className="relative">
                    <KeyRound className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-slate-400" />
                    <Input
                      type={show ? 'text' : 'password'}
                      value={secret}
                      onChange={(e) => setSecret(e.target.value)}
                      invalid={!!err.pass}
                      placeholder="NIP pekerja atau password pengawas"
                      className="pl-10 pr-12"
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      onClick={() => setShow(!show)}
                      aria-label={show ? 'Sembunyikan' : 'Tampilkan'}
                      className="absolute right-1 top-0 grid size-11 place-items-center text-slate-400 transition hover:text-pln-navy"
                    >
                      {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </Field>
              </div>

              <div className="mt-6">
                <Button
                  type="submit"
                  variant="navy"
                  size="lg"
                  loading={loading}
                  className="w-full"
                >
                  <LogIn className="size-5" />
                  Masuk
                </Button>
              </div>

              <div className="mt-5 flex items-center justify-center gap-1.5 text-sm text-slate-500">
                <span>Belum punya akun pekerja?</span>
                <button
                  type="button"
                  onClick={() => {
                    setNotice('')
                    setRegErr({})
                    setMode('register')
                  }}
                  className="font-bold text-pln-dark underline-offset-4 transition hover:text-pln-navy hover:underline"
                >
                  Buat Akun
                </button>
              </div>
            </form>
          ) : (
            <form
              onSubmit={submitRegister}
              noValidate
              className="fade-up flex flex-col justify-center p-7 sm:p-10"
            >
              <div>
                <button
                  type="button"
                  onClick={() => {
                    setRegErr({})
                    setMode('login')
                  }}
                  className="inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold text-slate-500 transition hover:bg-slate-100 hover:text-pln-navy"
                >
                  <ArrowLeft className="size-3.5" />
                  Kembali ke Masuk
                </button>

                <h1 className="mt-3 text-2xl font-extrabold tracking-tight text-pln-navy">
                  Buat Akun Pekerja
                </h1>
                <p className="mt-1 text-sm text-slate-500">
                  Daftarkan Nama Lengkap dan NIP untuk langsung masuk.
                </p>
              </div>

              <div className="mt-6 space-y-4">
                <Field label="Nama Lengkap" error={regErr.name}>
                  <div className="relative">
                    <User className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-slate-400" />
                    <Input
                      value={regName}
                      onChange={(e) => setRegName(e.target.value)}
                      invalid={!!regErr.name}
                      placeholder="Contoh: Budi Santoso"
                      autoComplete="name"
                      className="pl-10"
                    />
                  </div>
                </Field>

                <Field label="Nomor Induk Pegawai (NIP)" error={regErr.nip}>
                  <div className="relative">
                    <IdCard className="pointer-events-none absolute left-3.5 top-3.5 size-4 text-slate-400" />
                    <Input
                      value={regNip}
                      onChange={(e) => setRegNip(e.target.value.toUpperCase())}
                      invalid={!!regErr.nip}
                      placeholder="Contoh: 9021888AB"
                      autoComplete="username"
                      className="pl-10 font-mono uppercase"
                    />
                  </div>
                </Field>
              </div>

              <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                <Button
                  type="button"
                  variant="ghost"
                  size="lg"
                  onClick={() => {
                    setRegErr({})
                    setMode('login')
                  }}
                  className="sm:w-1/3"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  variant="accent"
                  size="lg"
                  loading={regLoading}
                  className="flex-1"
                >
                  <UserPlus className="size-5" />
                  Daftarkan Akun
                </Button>
              </div>
            </form>
          )}

          {/* Right Pane: PLN ULTG Sawangan Photo Showcase */}
          <aside className="relative hidden flex-col justify-between overflow-hidden bg-pln-navy p-9 text-white lg:flex">
            {/* Real ULTG Sawangan Background Photo */}
            <img
              src={ultgSawanganBg}
              alt="Kantor PLN ULTG Sawangan"
              className="pointer-events-none absolute inset-0 h-full w-full object-cover object-[85%_center]"
            />
            {/* Balanced Dark PLN Overlay for Text Contrast */}
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-[#061c2e]/78 via-[#07243b]/68 to-[#041422]/88" />
            <div className="pointer-events-none absolute inset-0 bg-gradient-to-tr from-pln-navy/45 via-transparent to-pln/20" />

            <div className="relative">
              <span className="inline-flex items-center gap-1.5 rounded-md bg-pln-yellow px-2.5 py-1 font-mono text-[11px] font-extrabold uppercase tracking-wider text-pln-navy shadow-sm">
                Standar QC · 2026
              </span>
              <h2 className="mt-4 text-2xl font-extrabold leading-snug tracking-tight drop-shadow-xs">
                Setiap pekerjaan terdokumentasi, setiap data terverifikasi.
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-cyan-50/90 drop-shadow-xs">
                Memantau kelengkapan berkas pengerjaan dengan mudah, akurat, dan rapi sesuai
                standar operasional PLN.
              </p>
            </div>

            <div className="relative my-6 space-y-3">
              {highlights.map((h) => (
                <div
                  key={h.title}
                  className="flex items-start gap-3 rounded-2xl border border-white/18 bg-[#061c2e]/55 p-3.5 shadow-sm backdrop-blur-md"
                >
                  <div className="grid size-9 shrink-0 place-items-center rounded-xl bg-pln-light/25 text-pln-yellow ring-1 ring-white/15">
                    <h.icon className="size-4" />
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">{h.title}</p>
                    <p className="mt-0.5 text-xs text-cyan-100/85">{h.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="relative flex items-center justify-between border-t border-white/20 pt-4 text-xs text-cyan-100/85">
              <span className="font-semibold">ULTG Sawangan</span>
            </div>
          </aside>
        </div>
      </main>

      <footer className="relative z-10 text-center text-xs font-medium text-cyan-200/75">
        © 2026 ULTG SAWANGAN · PT PLN (PERSERO)
      </footer>
    </div>
  )
}
