import { useEffect, useRef } from 'react'
import { pb } from '../lib/pb'

export function useRealtime(collections, onChange, enabled = true) {
  const handler = useRef(onChange)
  handler.current = onChange
  const key = collections.join('|')

  useEffect(() => {
    if (!enabled) return undefined
    let active = true
    const unsubscribers = []

    for (const collection of collections) {
      pb.collection(collection)
        .subscribe('*', (event) => handler.current?.(event, collection))
        .then((unsubscribe) => {
          if (active) unsubscribers.push(unsubscribe)
          else unsubscribe()
        })
        .catch(() => {})
    }

    return () => {
      active = false
      for (const unsubscribe of unsubscribers) {
        try {
          unsubscribe()
        } catch {
          // la conexión ya pudo haberse cerrado
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, enabled])
}
