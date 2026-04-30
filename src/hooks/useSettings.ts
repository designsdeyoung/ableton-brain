import { useState, useEffect, useCallback } from 'react'

export interface AppSettings {
  openaiApiKey: string
  model: 'gpt-4o' | 'gpt-4o-mini'
  previewMode: boolean
  autoExecuteTimeout: 3000 | 5000 | 10000 | null
  windowOpacity: number
  abletonWsPort: number
  actionDelayMs: number
}

const DEFAULT_SETTINGS: AppSettings = {
  openaiApiKey: '',
  model: 'gpt-4o',
  previewMode: true,
  autoExecuteTimeout: 5000,
  windowOpacity: 0.9,
  abletonWsPort: 39050,
  actionDelayMs: 500,
}

export function useSettings() {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    window.electronAPI?.getSettings().then((s) => {
      setSettings((s as AppSettings) ?? DEFAULT_SETTINGS)
      setLoaded(true)
    })
  }, [])

  const save = useCallback(async (partial: Partial<AppSettings>) => {
    const updated = (await window.electronAPI?.saveSettings(partial)) as AppSettings
    setSettings(updated ?? { ...settings, ...partial })
    return updated
  }, [settings])

  return { settings, save, loaded }
}
