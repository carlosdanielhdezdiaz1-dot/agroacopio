import { useCallback, useEffect, useRef, useState } from 'react'

export function useAsync(fn, deps = [], { immediate = true } = {}) {
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(immediate)
  const [error, setError] = useState(null)
  const requestId = useRef(0)
  const fnRef = useRef(fn)
  fnRef.current = fn

  const run = useCallback(
    async (...args) => {
      const id = ++requestId.current
      setLoading(true)
      setError(null)
      try {
        const result = await fnRef.current(...args)
        if (id === requestId.current) setData(result)
        return result
      } catch (err) {
        if (id === requestId.current) setError(err)
        throw err
      } finally {
        if (id === requestId.current) setLoading(false)
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    deps,
  )

  useEffect(() => {
    if (immediate) run().catch(() => {})
  }, [run, immediate])

  return { data, loading, error, reload: run, setData }
}
