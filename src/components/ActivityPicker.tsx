import { useEffect, useMemo, useRef, useState } from 'react'
import { ChevronDown, ChevronRight, Check, Search, X, Zap } from 'lucide-react'
import { GROUPS, PHOTO_DEFS, type SelectedActivity } from '../data'

export function formatActivityLabel(v: SelectedActivity): string {
  return `${v.id}. ${v.nama}${v.subItem ? ` → ${v.subItem}` : ''}`
}

export default function ActivityPicker({
  value,
  onChange,
  placeholder = 'Pilih Jenis Pekerjaan',
  completedNos,
  className = '',
}: {
  value: SelectedActivity | null
  onChange: (v: SelectedActivity | null) => void
  placeholder?: string
  completedNos?: Set<number>
  className?: string
}) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [expanded, setExpanded] = useState<Set<number>>(new Set())
  const rootRef = useRef<HTMLDivElement>(null)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!open) return
    const onDocClick = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    document.addEventListener('mousedown', onDocClick)
    document.addEventListener('keydown', onKey)
    setTimeout(() => searchRef.current?.focus(), 40)
    return () => {
      document.removeEventListener('mousedown', onDocClick)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  const sections = useMemo(() => {
    const q = query.trim().toLowerCase()
    return GROUPS.map((seksi, idx) => {
      const items = PHOTO_DEFS.filter((d) => d.group === idx).filter((d) => {
        if (!q) return true
        const matchMain = `${d.no}. ${d.title}`.toLowerCase().includes(q)
        const matchSub = d.subItems?.some((s) => s.toLowerCase().includes(q)) ?? false
        return matchMain || matchSub
      })
      return { seksi, idx, items }
    }).filter((s) => s.items.length > 0)
  }, [query])

  const totalMatches = sections.reduce((sum, s) => sum + s.items.length, 0)

  const toggleExpand = (no: number) => {
    setExpanded((prev) => {
      const next = new Set(prev)
      if (next.has(no)) next.delete(no)
      else next.add(no)
      return next
    })
  }

  const pick = (no: number, nama: string, seksi: string, subItem: string | null) => {
    const next: SelectedActivity = { id: no, nama, subItem, seksi }
    onChange(next)
    setOpen(false)
    setQuery('')
    window.dispatchEvent(new CustomEvent('pekerjaan:dipilih', { detail: next }))
  }

  const clear = () => {
    onChange(null)
    setOpen(false)
    setQuery('')
    window.dispatchEvent(new CustomEvent('pekerjaan:dipilih', { detail: null }))
  }

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <input
        type="hidden"
        name="jenis_pekerjaan"
        value={value ? JSON.stringify(value) : ''}
        readOnly
      />

      {/* Trigger Button */}
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (!open && value?.subItem) {
            setExpanded((p) => new Set(p).add(value.id))
          }
          setOpen((v) => !v)
        }}
        className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-3.5 py-2 text-left transition-all focus:outline-none focus-visible:ring-4 focus-visible:ring-pln-light/30 ${
          value
            ? 'border-amber-400 bg-white text-pln-navy shadow-[inset_4px_0_0_#f59e0b]'
            : 'border-pln-navy bg-pln-navy text-white shadow-sm hover:bg-pln-navy-light'
        }`}
      >
        <span
          className={`grid size-8 shrink-0 place-items-center rounded-lg ${
            value ? 'bg-amber-50 text-amber-700' : 'bg-white/12 text-pln-yellow'
          }`}
        >
          <Zap className="size-4 fill-current" />
        </span>
        <span className="min-w-0 flex-1 leading-tight">
          {value && (
            <span className="block truncate text-[10px] font-extrabold uppercase tracking-wider text-amber-700">
              {value.seksi}
            </span>
          )}
          <span className="block truncate text-sm font-bold">
            {value ? formatActivityLabel(value) : placeholder}
          </span>
        </span>
        <ChevronDown
          className={`size-4 shrink-0 transition-transform duration-150 ${
            open ? 'rotate-180' : ''
          } ${value ? 'text-slate-500' : 'text-cyan-200'}`}
        />
      </button>

      {/* Mobile Backdrop */}
      {open && (
        <div
          className="fixed inset-0 z-40 bg-pln-navy/50 backdrop-blur-[1px] sm:hidden"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Dropdown / Mobile Bottom Sheet Panel */}
      {open && (
        <div
          role="listbox"
          aria-label="Daftar jenis pekerjaan"
          className="fade-up fixed inset-x-0 bottom-0 z-50 flex max-h-[82vh] flex-col overflow-hidden rounded-t-3xl border border-slate-200 bg-white shadow-2xl sm:absolute sm:inset-x-auto sm:bottom-auto sm:left-0 sm:top-[calc(100%+6px)] sm:max-h-[60vh] sm:w-[max(100%,440px)] sm:max-w-[calc(100vw-32px)] sm:rounded-2xl"
        >
          {/* Header + Search */}
          <div className="border-b border-slate-200/80 bg-slate-50/90 p-3">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-extrabold uppercase tracking-wider text-pln-navy">
                Pilih Jenis Pekerjaan (29 Kegiatan)
              </span>
              <div className="flex items-center gap-1.5">
                {value && (
                  <button
                    type="button"
                    onClick={clear}
                    className="rounded-lg border border-rose-200 bg-white px-2.5 py-1 text-xs font-bold text-rose-700 transition hover:bg-rose-50"
                  >
                    Hapus pilihan
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setOpen(false)}
                  aria-label="Tutup daftar"
                  className="grid size-8 place-items-center rounded-lg text-slate-500 hover:bg-slate-200/70 sm:hidden"
                >
                  <X className="size-4" />
                </button>
              </div>
            </div>
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-3 size-4 text-slate-400" />
              <input
                ref={searchRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari nomor atau nama kegiatan…"
                className="min-h-10 w-full rounded-xl border border-slate-300 bg-white pl-9 pr-3 text-sm text-pln-navy placeholder:text-slate-400 focus:border-pln focus:outline-none focus:ring-3 focus:ring-pln-light/20"
              />
            </div>
          </div>

          {/* Scrollable Sections */}
          <div className="flex-1 overflow-y-auto overscroll-contain">
            {totalMatches === 0 ? (
              <p className="px-4 py-10 text-center text-sm font-semibold text-slate-500">
                Kegiatan tidak ditemukan
              </p>
            ) : (
              sections.map((sec) => (
                <div key={sec.seksi}>
                  <div className="sticky top-0 z-10 flex items-center justify-between border-y border-slate-200/70 bg-slate-100/95 px-3.5 py-2 text-[11px] font-extrabold uppercase tracking-wider text-pln-navy backdrop-blur-xs">
                    <span>{sec.seksi}</span>
                    <span className="font-mono text-[10px] font-bold text-slate-500">
                      No. {sec.items[0].no}–{sec.items[sec.items.length - 1].no}
                    </span>
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {sec.items.map((d) => {
                      const hasSub = !!(d.subItems && d.subItems.length > 0)
                      const isExpanded =
                        hasSub &&
                        (expanded.has(d.no) ||
                          (query.trim().length > 0 &&
                            d.subItems!.some((s) =>
                              s.toLowerCase().includes(query.trim().toLowerCase()),
                            )))
                      const isSelected = !hasSub && value?.id === d.no
                      const hasSelectedSub = hasSub && value?.id === d.no
                      const isDone = completedNos?.has(d.no)

                      return (
                        <li key={d.no}>
                          <button
                            type="button"
                            role="option"
                            aria-selected={isSelected || hasSelectedSub}
                            aria-expanded={hasSub ? isExpanded : undefined}
                            onClick={() => {
                              if (hasSub) toggleExpand(d.no)
                              else pick(d.no, d.title, sec.seksi, null)
                            }}
                            className={`flex min-h-11 w-full items-start gap-2.5 border-l-3 px-3.5 py-2.5 text-left text-sm transition ${
                              isSelected || hasSelectedSub
                                ? 'border-l-amber-500 bg-amber-50/75 font-bold text-pln-navy'
                                : 'border-l-transparent text-slate-700 hover:bg-cyan-50/50'
                            }`}
                          >
                            <span
                              className={`mt-0.5 min-w-6 font-mono text-xs font-extrabold ${
                                isSelected || hasSelectedSub
                                  ? 'text-amber-700'
                                  : isDone
                                    ? 'text-emerald-600'
                                    : 'text-pln'
                              }`}
                            >
                              {d.no}.
                            </span>
                            <span className="flex-1 leading-snug">{d.title}</span>
                            <span className="flex shrink-0 items-center gap-1.5 pt-0.5">
                              {isDone && (
                                <span className="rounded bg-emerald-100 px-1.5 py-0.5 text-[10px] font-bold text-emerald-700">
                                  Ada Foto
                                </span>
                              )}
                              {hasSub ? (
                                <>
                                  {hasSelectedSub && value?.subItem ? (
                                    <span className="rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-extrabold text-white">
                                      {value.subItem}
                                    </span>
                                  ) : (
                                    <span className="text-[11px] font-semibold text-slate-400">
                                      {d.subItems!.length} opsi
                                    </span>
                                  )}
                                  <ChevronRight
                                    className={`size-4 text-slate-400 transition-transform ${
                                      isExpanded ? 'rotate-90 text-pln' : ''
                                    }`}
                                  />
                                </>
                              ) : (
                                isSelected && <Check className="size-4 text-amber-700" strokeWidth={2.8} />
                              )}
                            </span>
                          </button>

                          {hasSub && isExpanded && (
                            <div className="border-t border-dashed border-slate-200 bg-slate-50/90 py-1.5 pl-10 pr-3">
                              <p className="mb-1 text-[11px] font-bold text-amber-700">
                                Pilih salah satu sub-item:
                              </p>
                              <div className="space-y-1">
                                {d.subItems!.map((subName) => {
                                  const subActive =
                                    value?.id === d.no && value?.subItem === subName
                                  return (
                                    <button
                                      key={subName}
                                      type="button"
                                      role="option"
                                      aria-selected={subActive}
                                      onClick={() => pick(d.no, d.title, sec.seksi, subName)}
                                      className={`flex min-h-11 w-full items-center justify-between rounded-xl border px-3 text-left text-xs font-bold transition ${
                                        subActive
                                          ? 'border-amber-400 bg-amber-50 text-amber-900'
                                          : 'border-slate-200 bg-white text-pln-navy hover:border-pln hover:bg-cyan-50/50'
                                      }`}
                                    >
                                      <span>{subName}</span>
                                      {subActive && (
                                        <Check className="size-4 text-amber-700" strokeWidth={2.8} />
                                      )}
                                    </button>
                                  )
                                })}
                              </div>
                            </div>
                          )}
                        </li>
                      )
                    })}
                  </ul>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
