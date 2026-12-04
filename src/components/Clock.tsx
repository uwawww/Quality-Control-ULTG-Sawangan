import { useEffect, useState } from 'react'
import { localTzLabel } from '../data'

export default function Clock({
  className = '',
  tone = 'dark',
}: {
  className?: string
  tone?: 'dark' | 'light'
}) {
  const [now, setNow] = useState(new Date())
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(t)
  }, [])

  const tz = localTzLabel(now)
  const date = now.toLocaleDateString('id-ID', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  })
  const time = now
    .toLocaleTimeString('id-ID', {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: false,
    })
    .replace(/\./g, ':')

  const isDark = tone === 'dark'

  return (
    <div
      className={`no-print flex items-center gap-2.5 rounded-xl px-3 py-1.5 ${
        isDark
          ? 'border border-white/15 bg-white/10 text-white backdrop-blur-xs'
          : 'border border-slate-200/90 bg-white text-pln-navy shadow-xs'
      } ${className}`}
      aria-label={`Waktu saat ini ${tz}`}
    >
      <span className="relative flex size-2 shrink-0">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-pln-yellow opacity-75" />
        <span className="relative inline-flex size-2 rounded-full bg-pln-yellow" />
      </span>
      <div className="leading-tight">
        <p className={`font-mono text-xs font-bold tabular-nums sm:text-sm ${isDark ? 'text-white' : 'text-pln-navy'}`}>
          {time} <span className={isDark ? 'text-pln-yellow' : 'text-pln'}>{tz}</span>
        </p>
        <p className={`hidden text-[10px] font-medium md:block ${isDark ? 'text-cyan-200/80' : 'text-slate-500'}`}>
          {date}
        </p>
      </div>
    </div>
  )
}
