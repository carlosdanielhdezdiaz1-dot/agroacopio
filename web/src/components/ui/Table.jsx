import { cn } from '../../lib/format'

export function Table({ className, children }) {
  return (
    <div className="overflow-x-auto">
      <table className={cn('min-w-full divide-y divide-stone-200 text-sm', className)}>
        {children}
      </table>
    </div>
  )
}

export function Th({ className, children, ...props }) {
  return (
    <th className={cn('table-head px-4 py-3 font-semibold', className)} {...props}>
      {children}
    </th>
  )
}

export function Td({ className, children, ...props }) {
  return (
    <td className={cn('px-4 py-3 align-middle', className)} {...props}>
      {children}
    </td>
  )
}

export function Tr({ className, children, ...props }) {
  return (
    <tr
      className={cn('border-b border-stone-100 last:border-0 hover:bg-stone-50/70', className)}
      {...props}
    >
      {children}
    </tr>
  )
}
