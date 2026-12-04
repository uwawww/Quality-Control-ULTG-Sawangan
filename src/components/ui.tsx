import { useEffect, useRef, useState, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from 'react'
import { X, Upload, Trash2, RefreshCw, FileText, Loader2, ImagePlus, CheckCircle2, AlertCircle, Clock4, PencilLine } from 'lucide-react'
import logoPln from '../assets/logo-pln.png'
import { fmtSize, MAX_FILE_SIZE_BYTES, type FileInfo, type Status } from '../data'
import { apiUploadFile } from '../api'

export function PlnLogo({ size = 40, framed = true }: { size?: number; framed?: boolean }) {
  if (!framed) {
    return (
      <img
        src={logoPln}
        alt="Logo PLN"
        width={size}
        height={size}
        className="shrink-0 rounded-lg object-cover"
        style={{ width: size, height: size }}
      />
    )
  }
  return (
    <div
      className="relative grid shrink-0 place-items-center overflow-hidden rounded-xl bg-white p-1 shadow-sm ring-1 ring-slate-900/10"
      style={{ width: size + 6, height: size + 6 }}
    >
      <img
        src={logoPln}
        alt="Logo PLN"
        width={size}
        height={size}
        className="h-full w-full rounded-lg object-cover"
      />
    </div>
  )
}

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'accent' | 'navy' | 'dark-ghost'
  size?: 'sm' | 'md' | 'lg'
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading,
  className = '',
  children,
  disabled,
  ...p
}: BtnProps) {
  const v = {
    primary:
      'bg-gradient-to-b from-pln-light to-pln text-white shadow-[0_2px_10px_rgba(0,126,167,0.28),inset_0_1px_0_rgba(255,255,255,0.25)] hover:from-[#0099b5] hover:to-pln-dark active:scale-[0.985]',
    navy:
      'bg-gradient-to-b from-pln-navy-light to-pln-navy text-white shadow-[0_2px_10px_rgba(9,35,54,0.28),inset_0_1px_0_rgba(255,255,255,0.14)] hover:from-[#144365] hover:to-[#081d2d] active:scale-[0.985]',
    accent:
      'bg-gradient-to-b from-[#ffe033] to-pln-yellow text-pln-navy shadow-[0_2px_12px_rgba(255,214,0,0.35),inset_0_1px_0_rgba(255,255,255,0.5)] hover:from-[#ffd600] hover:to-[#efc500] active:scale-[0.985]',
    secondary:
      'bg-white text-pln-navy border border-slate-300/90 shadow-xs hover:border-pln hover:bg-cyan-50/50 hover:text-pln-dark active:scale-[0.985]',
    ghost:
      'bg-transparent text-slate-600 hover:bg-slate-200/60 hover:text-pln-navy active:scale-[0.985]',
    'dark-ghost':
      'bg-white/10 text-white border border-white/15 hover:bg-white/20 active:scale-[0.985]',
    danger:
      'bg-gradient-to-b from-[#f03e43] to-pln-red text-white shadow-[0_2px_10px_rgba(229,37,42,0.25)] hover:from-[#dc2626] hover:to-[#b91c1c] active:scale-[0.985]',
    success:
      'bg-gradient-to-b from-emerald-500 to-emerald-600 text-white shadow-[0_2px_10px_rgba(16,185,129,0.28),inset_0_1px_0_rgba(255,255,255,0.2)] hover:from-emerald-600 hover:to-emerald-700 active:scale-[0.985]',
  }[variant]

  const s = {
    sm: 'min-h-9 px-3 text-xs rounded-lg',
    md: 'min-h-10 px-4 text-sm rounded-xl',
    lg: 'min-h-12 px-5 text-sm sm:text-base rounded-xl',
  }[size]

  return (
    <button
      {...p}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 font-bold tracking-[-0.01em] transition-all duration-150 focus:outline-none focus-visible:ring-4 focus-visible:ring-pln-light/35 disabled:pointer-events-none disabled:opacity-50 ${v} ${s} ${className}`}
    >
      {loading && <Loader2 className="size-4 animate-spin" />}
      {children}
    </button>
  )
}

const BADGE_STYLE: Record<Status, { wrap: string; icon: typeof CheckCircle2; pulse?: boolean }> = {
  'Belum Lengkap': {
    wrap: 'bg-rose-50 text-rose-700 border-rose-200/90',
    icon: AlertCircle,
  },
  'Sedang Diisi': {
    wrap: 'bg-amber-50 text-amber-800 border-amber-300/80',
    icon: PencilLine,
  },
  'Menunggu Verifikasi': {
    wrap: 'bg-cyan-50 text-pln-dark border-cyan-300/80',
    icon: Clock4,
    pulse: true,
  },
  Terverifikasi: {
    wrap: 'bg-emerald-50 text-emerald-700 border-emerald-300/80',
    icon: CheckCircle2,
  },
}

export function Badge({ status }: { status: Status }) {
  const cfg = BADGE_STYLE[status]
  const Icon = cfg.icon
  return (
    <span
      className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-lg border px-2.5 py-1 text-xs font-bold tracking-tight ${cfg.wrap}`}
    >
      <span className="relative flex size-3.5 items-center justify-center">
        {cfg.pulse && (
          <span className="absolute inline-flex size-full animate-ping rounded-full bg-pln-light/40" />
        )}
        <Icon className="relative size-3.5" strokeWidth={2.4} />
      </span>
      {status}
    </span>
  )
}

export function ProgressBar({
  value,
  showLabel = true,
  inverted = false,
  className = '',
}: {
  value: number
  showLabel?: boolean
  inverted?: boolean
  className?: string
}) {
  const fill =
    value >= 100
      ? 'from-emerald-400 to-emerald-500'
      : value >= 50
        ? 'from-pln-light to-pln'
        : value > 0
          ? 'from-[#ffe033] to-amber-500'
          : 'from-rose-400 to-rose-500'

  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div
        className={`h-2 flex-1 overflow-hidden rounded-full ${inverted ? 'bg-white/15' : 'bg-slate-200/90'}`}
        role="progressbar"
        aria-valuenow={value}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <div
          className={`h-full rounded-full bg-gradient-to-r transition-all duration-500 ${fill}`}
          style={{ width: `${Math.max(value, value > 0 ? 4 : 0)}%` }}
        />
      </div>
      {showLabel && (
        <span
          className={`w-11 text-right font-mono text-xs font-bold tabular-nums ${inverted ? 'text-pln-yellow' : 'text-pln-navy'}`}
        >
          {value}%
        </span>
      )}
    </div>
  )
}

export function Card({
  children,
  className = '',
  hoverable = false,
}: {
  children: ReactNode
  className?: string
  hoverable?: boolean
}) {
  return (
    <div
      className={`rounded-2xl border border-slate-200/90 bg-white p-5 shadow-[0_1px_3px_rgba(9,35,54,0.05),0_8px_24px_rgba(9,35,54,0.04)] ${hoverable ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-pln-light/60 hover:shadow-[0_10px_28px_rgba(0,126,167,0.12)]' : ''} ${className}`}
    >
      {children}
    </div>
  )
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  footer,
  wide,
}: {
  open: boolean
  onClose: () => void
  title: string
  subtitle?: string
  children: ReactNode
  footer?: ReactNode
  wide?: boolean
}) {
  useEffect(() => {
    if (!open) return
    const h = (e: KeyboardEvent) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', h)
    return () => window.removeEventListener('keydown', h)
  }, [open, onClose])
  if (!open) return null
  return (
    <div
      className="no-print fixed inset-0 z-50 grid place-items-end bg-pln-navy/65 p-0 backdrop-blur-xs sm:place-items-center sm:p-4"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className={`fade-up flex max-h-[94vh] w-full flex-col overflow-hidden rounded-t-3xl bg-white shadow-2xl ring-1 ring-slate-900/10 sm:rounded-2xl ${wide ? 'sm:max-w-2xl' : 'sm:max-w-md'}`}
      >
        <div className="flex items-center justify-between bg-pln-navy px-5 py-4 text-white">
          <div>
            <h2 className="text-base font-extrabold tracking-tight sm:text-lg">{title}</h2>
            {subtitle && <p className="mt-0.5 text-xs text-cyan-200/80">{subtitle}</p>}
          </div>
          <button
            onClick={onClose}
            aria-label="Tutup"
            className="grid size-9 place-items-center rounded-xl bg-white/10 text-white/80 transition hover:bg-white/20 hover:text-white"
          >
            <X className="size-4" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-5">{children}</div>
        {footer && (
          <div className="flex flex-col-reverse gap-2 border-t border-slate-200/80 bg-slate-50/80 px-5 py-3.5 sm:flex-row sm:justify-end">
            {footer}
          </div>
        )}
      </div>
    </div>
  )
}

export function Tabs<T extends string | number>({
  tabs,
  value,
  onChange,
  variant = 'pills',
}: {
  tabs: { id: T; label: string; badge?: string; done?: boolean }[]
  value: T
  onChange: (v: T) => void
  variant?: 'pills' | 'segment'
}) {
  if (variant === 'segment') {
    return (
      <div
        className="inline-flex w-full gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/90 bg-white p-1.5 shadow-xs"
        role="tablist"
      >
        {tabs.map((t) => {
          const active = value === t.id
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => onChange(t.id)}
              className={`flex min-h-10 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl px-3.5 text-sm font-bold transition-all ${
                active
                  ? 'bg-pln-navy text-white shadow-sm'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-pln-navy'
              }`}
            >
              <span>{t.label}</span>
              {t.badge && (
                <span
                  className={`rounded-md px-1.5 py-0.5 font-mono text-[11px] font-bold ${
                    active ? 'bg-pln-yellow text-pln-navy' : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {t.badge}
                </span>
              )}
            </button>
          )
        })}
      </div>
    )
  }

  return (
    <div
      className="grid gap-2 sm:grid-cols-3"
      role="tablist"
    >
      {tabs.map((t) => {
        const active = value === t.id
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={active}
            onClick={() => onChange(t.id)}
            className={`group flex min-h-12 items-center justify-between gap-2 rounded-xl border px-4 py-2.5 text-left text-sm font-bold transition-all ${
              active
                ? 'border-pln bg-gradient-to-r from-pln-navy to-pln-navy-light text-white shadow-[0_6px_18px_rgba(9,35,54,0.18)]'
                : 'border-slate-200 bg-white text-slate-600 hover:border-pln-light/60 hover:text-pln-navy'
            }`}
          >
            <span className="truncate">{t.label}</span>
            {t.badge && (
              <span
                className={`shrink-0 rounded-lg px-2 py-0.5 font-mono text-xs font-bold ${
                  active
                    ? 'bg-pln-yellow text-pln-navy'
                    : t.done
                      ? 'bg-emerald-100 text-emerald-700'
                      : 'bg-slate-100 text-slate-600 group-hover:bg-cyan-50 group-hover:text-pln'
                }`}
              >
                {t.badge}
              </span>
            )}
          </button>
        )
      })}
    </div>
  )
}

export function Field({
  label,
  error,
  hint,
  children,
}: {
  label: string
  error?: string
  hint?: string
  children: ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-bold uppercase tracking-wider text-slate-600">
        {label}
      </span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
      {error && (
        <span className="mt-1 block text-xs font-semibold text-pln-red" role="alert">
          {error}
        </span>
      )}
    </label>
  )
}

export function Input({
  invalid,
  className = '',
  ...p
}: InputHTMLAttributes<HTMLInputElement> & { invalid?: boolean }) {
  return (
    <input
      {...p}
      className={`min-h-11 w-full rounded-xl border bg-slate-50/70 px-3.5 text-sm font-medium text-pln-navy placeholder:font-normal placeholder:text-slate-400 transition focus:bg-white focus:outline-none focus:ring-4 disabled:bg-slate-100 disabled:text-slate-500 ${
        invalid
          ? 'border-pln-red/70 bg-rose-50/40 focus:border-pln-red focus:ring-rose-200/60'
          : 'border-slate-300/90 hover:border-slate-400 focus:border-pln focus:ring-pln-light/20'
      } ${className}`}
    />
  )
}

export function EmptyState({
  icon,
  title,
  text,
}: {
  icon: ReactNode
  title: string
  text: string
}) {
  return (
    <div className="grid place-items-center rounded-2xl border border-dashed border-slate-300/90 bg-white/95 px-6 py-12 text-center shadow-lg backdrop-blur-sm">
      <div className="mb-3 grid size-14 place-items-center rounded-2xl bg-pln-navy text-pln-yellow shadow-sm">
        {icon}
      </div>
      <p className="text-base font-extrabold text-pln-navy">{title}</p>
      <p className="mt-1 max-w-sm text-sm text-slate-500">{text}</p>
    </div>
  )
}

/** Slot unggah lossless (maks. 5 MB, 100% tanpa perubahan kualitas, disimpan di server PHP) */
export function UploadSlot({
  file,
  onChange,
  kind = 'file',
  label,
  disabled,
  compact,
}: {
  file: FileInfo | null
  onChange: (f: FileInfo | null) => void
  kind?: 'file' | 'image'
  label?: string
  disabled?: boolean
  compact?: boolean
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  const pick = async (f?: File) => {
    if (!f) return
    setErr('')
    if (f.size > MAX_FILE_SIZE_BYTES) {
      setErr(
        `Ukuran file (${fmtSize(f.size)}) melebihi batas maksimal 5 MB. Kompres file maksimal 5 MB tanpa menurunkan kualitas lalu coba lagi.`,
      )
      return
    }
    if (f.size <= 0) {
      setErr('Berkas kosong tidak dapat diunggah.')
      return
    }
    setBusy(true)
    const res = await apiUploadFile(f)
    setBusy(false)
    if (!res.ok || !res.file) {
      setErr(res.message ?? 'Gagal mengunggah berkas ke server.')
      return
    }
    onChange(res.file)
  }

  const input = (
    <input
      ref={ref}
      type="file"
      hidden
      accept={
        kind === 'image'
          ? 'image/*'
          : '.pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.zip,.jpg,.jpeg,.png,.webp'
      }
      onChange={(e) => {
        void pick(e.target.files?.[0])
        e.target.value = ''
      }}
    />
  )

  if (busy) {
    return (
      <div className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-pln-light/50 bg-cyan-50/70 px-3 text-sm font-bold text-pln-dark">
        <Loader2 className="size-4 animate-spin text-pln" /> Mengunggah & mengompresi lossless…
      </div>
    )
  }

  if (!file) {
    return (
      <div className="space-y-1.5">
        {input}
        <button
          type="button"
          disabled={disabled}
          onClick={() => ref.current?.click()}
          className={`group flex w-full items-center justify-center gap-2 rounded-xl border border-dashed border-pln/45 bg-cyan-50/35 text-sm font-bold text-pln-dark transition hover:border-pln hover:bg-cyan-50/80 disabled:opacity-50 ${
            kind === 'image' && !compact ? 'min-h-32 flex-col px-3 py-4' : 'min-h-11 flex-row px-3'
          }`}
        >
          <span className="grid size-8 place-items-center rounded-lg bg-white text-pln shadow-xs ring-1 ring-pln/15 transition group-hover:scale-105 group-hover:bg-pln group-hover:text-white">
            {kind === 'image' ? <ImagePlus className="size-4" /> : <Upload className="size-4" />}
          </span>
          <span className="flex flex-col items-center">
            <span>{label ?? (kind === 'image' ? 'Pilih / Unggah Foto' : 'Unggah Dokumen')}</span>
            <span className="text-[11px] font-medium text-slate-500">
              Maks. 5 MB · Kualitas asli terjaga (lossless)
            </span>
          </span>
        </button>
        {err && (
          <p className="flex items-start gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-pln-red ring-1 ring-rose-200" role="alert">
            <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
            <span>{err}</span>
          </p>
        )}
      </div>
    )
  }

  return (
    <div className="space-y-1.5">
      <div className="rounded-xl border border-emerald-200/90 bg-emerald-50/35 p-2">
        {input}
        <div className="flex items-center gap-3">
          {kind === 'image' ? (
            <img
              src={file.url}
              alt={file.name}
              className={`${compact ? 'size-14' : 'size-20'} shrink-0 rounded-lg object-cover ring-1 ring-slate-900/10`}
            />
          ) : (
            <div className="grid size-10 shrink-0 place-items-center rounded-lg bg-pln-navy text-pln-yellow">
              <FileText className="size-5" />
            </div>
          )}
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-bold text-pln-navy">{file.name}</p>
            <p className="font-mono text-xs text-slate-500">
              {fmtSize(file.size)} · Kualitas Asli
            </p>
          </div>
          {!disabled && (
            <div className="flex shrink-0 gap-1">
              <button
                type="button"
                onClick={() => ref.current?.click()}
                aria-label="Ganti file"
                className="grid size-9 place-items-center rounded-lg bg-white text-pln shadow-xs ring-1 ring-slate-200 transition hover:bg-pln hover:text-white"
              >
                <RefreshCw className="size-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  setErr('')
                  onChange(null)
                }}
                aria-label="Hapus file"
                className="grid size-9 place-items-center rounded-lg bg-white text-pln-red shadow-xs ring-1 ring-slate-200 transition hover:bg-pln-red hover:text-white"
              >
                <Trash2 className="size-4" />
              </button>
            </div>
          )}
        </div>
      </div>
      {err && (
        <p className="flex items-start gap-1.5 rounded-lg bg-rose-50 px-2.5 py-1.5 text-xs font-semibold text-pln-red ring-1 ring-rose-200" role="alert">
          <AlertCircle className="mt-0.5 size-3.5 shrink-0" />
          <span>{err}</span>
        </p>
      )}
    </div>
  )
}
