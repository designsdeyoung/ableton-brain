import { useState } from 'react'
import type { AppSettings } from '../hooks/useSettings'

interface Props {
  settings: AppSettings
  onSave: (partial: Partial<AppSettings>) => Promise<unknown>
  onClose: () => void
}

export default function SettingsPanel({ settings, onSave, onClose }: Props) {
  const [apiKey, setApiKey] = useState(settings.openaiApiKey)
  const [model, setModel] = useState(settings.model)
  const [previewMode, setPreviewMode] = useState(settings.previewMode)
  const [timeout, setTimeout_] = useState<AppSettings['autoExecuteTimeout']>(settings.autoExecuteTimeout)
  const [opacity, setOpacity] = useState(settings.windowOpacity)
  const [port, setPort] = useState(settings.abletonWsPort)
  const [pingResult, setPingResult] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const handleSave = async () => {
    setSaving(true)
    await onSave({ openaiApiKey: apiKey, model, previewMode, autoExecuteTimeout: timeout, windowOpacity: opacity, abletonWsPort: port })
    setSaving(false)
    onClose()
  }

  const handlePing = async () => {
    setPingResult('Pinging…')
    try {
      const res = await window.electronAPI?.pingAbleton()
      if (res?.success) {
        setPingResult(`Connected! ${res.ms}ms`)
      } else {
        setPingResult(`Failed: ${res?.error ?? 'No response'}`)
      }
    } catch {
      setPingResult('Error: could not reach Ableton')
    }
  }

  return (
    <div className="absolute inset-0 z-50 flex flex-col bg-black/90 backdrop-blur-xl rounded-3xl animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-white/8">
        <span className="text-sm font-medium text-white/80">Settings</span>
        <button
          onClick={onClose}
          className="text-white/40 hover:text-white/80 transition-colors"
          aria-label="Close"
        >
          ✕
        </button>
      </div>

      {/* Scrollable content */}
      <div className="flex-1 overflow-y-auto px-4 py-4 flex flex-col gap-5">

        {/* OpenAI API Key */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-white/50 font-medium">OpenAI API Key</label>
          <input
            type="password"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="sk-..."
            className="bg-white/6 border border-white/10 rounded-xl px-3 py-2 text-sm text-white/80 placeholder:text-white/20 outline-none focus:border-accent/40 font-mono"
          />
          <p className="text-[10px] text-white/25">Stored locally. Never sent anywhere except OpenAI.</p>
        </div>

        {/* Model */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-white/50 font-medium">Model</label>
          <div className="flex gap-2">
            {(['gpt-4o', 'gpt-4o-mini'] as const).map((m) => (
              <button
                key={m}
                onClick={() => setModel(m)}
                className={`flex-1 py-1.5 rounded-xl text-xs font-mono transition-colors ${
                  model === m
                    ? 'bg-accent text-black'
                    : 'bg-white/6 text-white/50 hover:bg-white/10'
                }`}
              >
                {m}
              </button>
            ))}
          </div>
        </div>

        {/* Preview Mode */}
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-white/70">Preview before executing</p>
            <p className="text-[10px] text-white/30">Shows actions for approval before running</p>
          </div>
          <button
            onClick={() => setPreviewMode((v) => !v)}
            className={`relative w-10 h-5.5 rounded-full transition-colors ${previewMode ? 'bg-accent' : 'bg-white/15'}`}
            style={{ height: '22px' }}
          >
            <span
              className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${previewMode ? 'translate-x-5' : 'translate-x-0.5'}`}
            />
          </button>
        </div>

        {/* Auto-execute timeout */}
        {previewMode && (
          <div className="flex flex-col gap-1.5">
            <label className="text-xs text-white/50 font-medium">Auto-execute after</label>
            <div className="grid grid-cols-4 gap-1">
              {([3000, 5000, 10000, null] as const).map((t) => (
                <button
                  key={String(t)}
                  onClick={() => setTimeout_(t)}
                  className={`py-1.5 rounded-xl text-xs transition-colors ${
                    timeout === t
                      ? 'bg-accent text-black'
                      : 'bg-white/6 text-white/50 hover:bg-white/10'
                  }`}
                >
                  {t === null ? 'Ask' : `${t / 1000}s`}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Opacity */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-white/50 font-medium">Window opacity — {Math.round(opacity * 100)}%</label>
          <input
            type="range"
            min={60}
            max={100}
            value={Math.round(opacity * 100)}
            onChange={(e) => setOpacity(Number(e.target.value) / 100)}
            className="accent-accent w-full"
          />
        </div>

        {/* Ableton port */}
        <div className="flex flex-col gap-1.5">
          <label className="text-xs text-white/50 font-medium">Ableton WebSocket Port</label>
          <div className="flex gap-2">
            <input
              type="number"
              value={port}
              onChange={(e) => setPort(Number(e.target.value))}
              className="flex-1 bg-white/6 border border-white/10 rounded-xl px-3 py-2 text-sm text-white/80 font-mono outline-none focus:border-accent/40"
            />
            <button
              onClick={handlePing}
              className="px-3 py-2 rounded-xl bg-white/6 hover:bg-white/10 text-xs text-white/60 transition-colors whitespace-nowrap"
            >
              Test Connection
            </button>
          </div>
          {pingResult && (
            <p className={`text-[10px] ${pingResult.startsWith('Connected') ? 'text-accent' : 'text-red-400'}`}>
              {pingResult}
            </p>
          )}
        </div>
      </div>

      {/* Footer */}
      <div className="px-4 pb-4 pt-2 border-t border-white/8">
        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full h-9 rounded-xl bg-accent hover:bg-accent-dark disabled:opacity-50 text-black text-sm font-medium transition-colors"
        >
          {saving ? 'Saving…' : 'Save Settings'}
        </button>
      </div>
    </div>
  )
}
