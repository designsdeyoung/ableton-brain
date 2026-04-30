import Store from 'electron-store'

export interface AppSettings {
  openaiApiKey: string
  model: 'gpt-4o' | 'gpt-4o-mini'
  previewMode: boolean
  autoExecuteTimeout: 3000 | 5000 | 10000 | null // null = always ask
  windowOpacity: number // 0.6–1.0
  abletonWsPort: number
  actionDelayMs: number
}

const DEFAULTS: AppSettings = {
  openaiApiKey: '',
  model: 'gpt-4o',
  previewMode: true,
  autoExecuteTimeout: 5000,
  windowOpacity: 0.9,
  abletonWsPort: 39050,
  actionDelayMs: 500,
}

const store = new Store<AppSettings>({
  name: 'ableton-brain',
  defaults: DEFAULTS,
  encryptionKey: 'ableton-brain-local-v1',
})

export function getSettings(): AppSettings {
  return {
    openaiApiKey: store.get('openaiApiKey'),
    model: store.get('model'),
    previewMode: store.get('previewMode'),
    autoExecuteTimeout: store.get('autoExecuteTimeout'),
    windowOpacity: store.get('windowOpacity'),
    abletonWsPort: store.get('abletonWsPort'),
    actionDelayMs: store.get('actionDelayMs'),
  }
}

export function saveSettings(partial: Partial<AppSettings>): AppSettings {
  for (const [key, value] of Object.entries(partial) as [keyof AppSettings, AppSettings[keyof AppSettings]][]) {
    store.set(key, value)
  }
  return getSettings()
}
