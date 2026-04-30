// Augment Window with the electronAPI bridge exposed by preload.ts

interface ElectronAPI {
  sendMessage: (msg: string) => Promise<unknown>
  onAbletonStatus: (cb: (event: unknown, status: string) => void) => void
  onAIResponse: (cb: (event: unknown, data: unknown) => void) => void
  getSettings: () => Promise<unknown>
  saveSettings: (s: unknown) => Promise<unknown>
  onActionPreview: (cb: (event: unknown, data: unknown) => void) => void
  confirmAction: (id: string) => Promise<void>
  cancelAction: (id: string) => Promise<void>
  pingAbleton: () => Promise<{ success: boolean; ms?: number; error?: string }>
  removeListener: (channel: string, cb: (...args: unknown[]) => void) => void
}

interface Window {
  electronAPI: ElectronAPI
}
