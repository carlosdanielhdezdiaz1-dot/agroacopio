import { CalendarDays, Menu } from 'lucide-react'
import { useLocation } from 'react-router-dom'
import { navGroups } from './nav'

const navItems = navGroups.flatMap((group) => group.items)

function currentSection(pathname) {
  if (pathname === '/') return 'Resumen'
  const match = navItems
    .filter((item) => item.to !== '/')
    .find((item) => pathname === item.to || pathname.startsWith(`${item.to}/`))
  return match?.label || 'Panel'
}

export default function Topbar({ onMenu }) {
  const { pathname } = useLocation()
  const today = new Intl.DateTimeFormat('es-CU', {
    weekday: 'long',
    day: '2-digit',
    month: 'long',
  }).format(new Date())

  return (
    <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-stone-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onMenu}
          className="rounded-lg p-2 text-stone-600 transition hover:bg-stone-100 lg:hidden"
          aria-label="Abrir menú"
        >
          <Menu className="h-5 w-5" />
        </button>
        <div className="min-w-0">
          <p className="text-[11px] uppercase tracking-wide text-stone-400">Centro de acopio</p>
          <p className="truncate text-sm font-semibold text-stone-800">{currentSection(pathname)}</p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2 text-xs text-stone-500">
        <span className="hidden items-center gap-1.5 sm:inline-flex">
          <CalendarDays className="h-4 w-4" aria-hidden="true" />
          <span className="capitalize">{today}</span>
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 font-medium text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" aria-hidden="true" />
          En vivo
        </span>
      </div>
    </header>
  )
}
