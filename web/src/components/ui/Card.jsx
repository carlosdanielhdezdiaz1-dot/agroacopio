import { cn } from '../../lib/format'

export function Card({ className, children, ...props }) {
  return (
    <section className={cn('card', className)} {...props}>
      {children}
    </section>
  )
}

export function CardHeader({ title, description, actions, className, children }) {
  return (
    <header
      className={cn(
        'flex flex-col gap-3 border-b border-stone-100 px-5 py-4 sm:flex-row sm:items-center sm:justify-between',
        className,
      )}
    >
      <div className="min-w-0">
        {title ? <h2 className="text-base font-semibold text-stone-900">{title}</h2> : null}
        {description ? (
          <p className="mt-0.5 text-sm text-stone-500">{description}</p>
        ) : null}
        {children}
      </div>
      {actions ? <div className="flex shrink-0 items-center gap-2">{actions}</div> : null}
    </header>
  )
}

export function CardBody({ className, children }) {
  return <div className={cn('p-5', className)}>{children}</div>
}
