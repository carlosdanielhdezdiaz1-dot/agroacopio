import { Loader2 } from 'lucide-react'
import { cn } from '../../lib/format'

const variants = {
  primary:
    'bg-brand-700 text-white shadow-sm hover:bg-brand-800 focus-visible:ring-brand-500 disabled:bg-brand-700/50',
  secondary:
    'border border-stone-300 bg-white text-stone-700 shadow-sm hover:bg-stone-50 disabled:bg-stone-100',
  ghost: 'text-stone-600 hover:bg-stone-100 disabled:text-stone-400',
  danger:
    'bg-rose-600 text-white shadow-sm hover:bg-rose-700 focus-visible:ring-rose-500 disabled:bg-rose-600/50',
  success:
    'bg-emerald-600 text-white shadow-sm hover:bg-emerald-700 focus-visible:ring-emerald-500 disabled:bg-emerald-600/50',
  warning:
    'bg-amber-500 text-white shadow-sm hover:bg-amber-600 focus-visible:ring-amber-500 disabled:bg-amber-500/50',
  outline:
    'border border-brand-600 bg-transparent text-brand-700 hover:bg-brand-50 disabled:border-brand-300 disabled:text-brand-400',
}

const sizes = {
  sm: 'h-8 gap-1.5 px-3 text-xs',
  md: 'h-10 gap-2 px-4 text-sm',
  lg: 'h-11 gap-2 px-5 text-sm',
  icon: 'h-9 w-9',
}

export default function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  icon: Icon,
  className,
  children,
  disabled,
  type = 'button',
  ...props
}) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center rounded-lg font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed',
        variants[variant],
        sizes[size],
        className,
      )}
      {...props}
    >
      {loading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : Icon ? (
        <Icon className="h-4 w-4" aria-hidden="true" />
      ) : null}
      {children}
    </button>
  )
}
