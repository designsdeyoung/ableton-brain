import { contextBridge, ipcRenderer } from 'electron'

export interface ElectronAPI {
  sendMessage: (msg: string) => Promise<unknown>
  onAbletonStatus: (cb: (event: Electron.IpcRendererEvent, status: string) => void) => void
  onAIResponse: (cb: (event: Electron.IpcRendererEvent, data: unknown) => void) => void
  getSettings: () => Promise<unknown>
  saveSettings: (s: unknown) => Promise<unknown>
  onActionPreview: (cb: (event: Electron.IpcRendererEvent, data: unknown) => void) => void
  confirmAction: (id: string) => Promise<void>
  cancelAction: (id: string) => Promise<void>
  pingAbleton: () => Promise<{ success: boolean; ms?: number; error?: string }>
  removeListener: (channel: string, cb: (...args: unknown[]) => void) => void
}

contextBridge.exposeInMainWorld('electronAPI', {
  sendMessage: (msg: string) => ipcRenderer.invoke('send-message', msg),
  onAbletonStatus: (cb: (event: Electron.IpcRendererEvent, status: string) => void) =>
    ipcRenderer.on('ableton-status', cb),
  onAIResponse: (cb: (event: Electron.IpcRendererEvent, data: unknown) => void) =>
    ipcRenderer.on('ai-response', cb),
  getSettings: () => ipcRenderer.invoke('get-settings'),
  saveSettings: (s: unknown) => ipcRenderer.invoke('save-settings', s),
  onActionPreview: (cb: (event: Electron.IpcRendererEvent, data: unknown) => void) =>
    ipcRenderer.on('action-preview', cb),
  confirmAction: (id: string) => ipcRenderer.invoke('confirm-action', id),
  cancelAction: (id: string) => ipcRenderer.invoke('cancel-action', id),
  pingAbleton: () => ipcRenderer.invoke('ping-ableton'),
  removeListener: (channel: string, cb: (...args: unknown[]) => void) =>
    ipcRenderer.removeListener(channel, cb),
} satisfies ElectronAPI)
