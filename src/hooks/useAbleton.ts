import { useState, useEffect } from 'react'

export type ConnectionStatus = 'connected' | 'disconnected' | 'connecting'

export function useAbleton() {
  const [status, setStatus] = useState<ConnectionStatus>('connecting')

  useEffect(() => {
    if (!window.electronAPI) return

    const handler = (_: unknown, s: string) => {
      setStatus(s as ConnectionStatus)
    }

    window.electronAPI.onAbletonStatus(handler as Parameters<typeof window.electronAPI.onAbletonStatus>[0])

    return () => {
      window.electronAPI?.removeListener('ableton-status', handler as Parameters<typeof window.electronAPI.removeListener>[1])
    }
  }, [])

  return { status }
}
