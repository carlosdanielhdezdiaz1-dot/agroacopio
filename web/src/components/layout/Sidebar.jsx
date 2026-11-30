import { NavLink } from 'react-router-dom'
import { Leaf, Server, X } from 'lucide-react'
import { cn } from '../../lib/format'
import { PB_URL } from '../../lib/pb'
import { navGroups } from './nav'

export default function Sidebar({ open, onClose }) {
  return (
    <>
      <div
        className={cn(
          'fixed inset-0 z-40 bg-stone-900/40 backdrop-blur-sm transition-opacity lg:hidden',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
        onClick={onClose}
        aria-hidden="true"
      />

      <aside
        className={cn(
          'fixed inset-y-0 left-0 z-50 flex w-72 shrink-0 flex-col bg-brand-950 text-brand-100 transition-transform duration-200 lg:static lg:z-auto lg:translate-x-0',
          open ? 'translate-x-0' : '-translate-x-full',
        )}
      >
        <div className="flex h-16 items-center justify-between gap-3 border-b border-white/10 px-5">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-500 text-brand-950">
              <Leaf className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-bold tracking-tight text-white">AgroAcopio</p>
              <p className="text-[11px] text-brand-300">Panel del centro</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-brand-200 transition hover:bg-white/10 lg:hidden"
            aria-label="Cerrar menú"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-wider text-brand-400">
                {group.label}
              </p>
              <ul className="space-y-1">
                {group.items.map((item) => {
                  const Icon = item.icon
                  return (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        onClick={onClose}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition',
                            isActive
                              ? 'bg-brand-500/15 text-white ring-1 ring-inset ring-brand-400/30'
                              : 'text-brand-200 hover:bg-white/5 hover:text-white',
                          )
                        }
                      >
                        <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                        {item.label}
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-white/10 px-5 py-4 text-[11px] text-brand-300">
          <p className="flex items-center gap-1.5">
            <Server className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="truncate">{PB_URL.replace(/^https?:\/\//, '')}</span>
          </p>
          <a
            href={`${PB_URL}/_/`}
            target="_blank"
            rel="noreferrer"
            className="mt-1 inline-block text-brand-400 underline-offset-2 transition hover:text-white hover:underline"
          >
            Abrir PocketBase
          </a>
        </div>
      </aside>
    </>
  )
}
