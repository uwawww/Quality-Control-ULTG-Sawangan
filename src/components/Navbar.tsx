import { LogOut, Zap } from 'lucide-react'
import { Button, PlnLogo } from './ui'
import Clock from './Clock'
import PlnEnergyBackdrop from './PlnEnergyBackdrop'

export default function Navbar({
  name,
  sub,
  role,
  initials,
  onLogout,
}: {
  name: string
  sub?: string
  role: string
  initials: string
  onLogout: () => void
}) {
  return (
    <header className="pln-login-canvas no-print sticky top-0 z-30 overflow-hidden text-white shadow-[0_8px_28px_rgba(2,12,24,0.38)]">
      <PlnEnergyBackdrop variant="navbar" />
      <div className="relative z-10 mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <PlnLogo size={34} />
          <div className="hidden min-w-0 leading-tight md:block">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-extrabold tracking-tight text-white">
                QC Internal ULTG Sawangan
              </span>
              <span className="inline-flex items-center gap-0.5 rounded bg-pln-yellow px-1.5 py-0.5 font-mono text-[10px] font-extrabold text-pln-navy">
                <Zap className="size-2.5 fill-current" />
                PLN
              </span>
            </div>
            <p className="text-[11px] font-medium text-cyan-200/80">
              PT PLN (Persero) · Unit Induk Transmisi JBB
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <Clock tone="dark" />
          <div className="hidden h-7 w-px bg-white/15 sm:block" />
          <div className="flex items-center gap-2.5 rounded-xl bg-white/10 px-2.5 py-1.5 ring-1 ring-white/15 backdrop-blur-xs">
            <div className="grid size-8 place-items-center rounded-lg bg-gradient-to-br from-pln-yellow to-amber-400 font-mono text-xs font-extrabold text-pln-navy">
              {initials}
            </div>
            <div className="hidden leading-tight sm:block">
              <p className="text-xs font-bold text-white">{name}</p>
              <p className="text-[11px] text-cyan-200/80">
                {sub && <span className="font-mono">{sub} · </span>}
                <span className="font-bold text-pln-yellow">{role}</span>
              </p>
            </div>
          </div>
          <Button variant="dark-ghost" size="sm" onClick={onLogout} className="!min-h-10 !px-3 backdrop-blur-xs">
            <LogOut className="size-4" />
            <span className="hidden sm:inline">Keluar</span>
          </Button>
        </div>
      </div>
    </header>
  )
}
