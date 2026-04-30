import { useState } from 'react'
import ChatHistory from './components/ChatHistory'
import ChatInput from './components/ChatInput'
import StatusBar from './components/StatusBar'
import SettingsPanel from './components/SettingsPanel'
import ActionPreviewPanel from './components/ActionPreview'
import { useChat } from './hooks/useChat'
import { useAbleton } from './hooks/useAbleton'
import { useSettings } from './hooks/useSettings'

export default function App() {
  const { messages, pending, isSending, sendMessage, confirmPreview, cancelPreview } = useChat()
  const { status } = useAbleton()
  const { settings, save } = useSettings()
  const [showSettings, setShowSettings] = useState(false)

  return (
    <div
      className="flex flex-col h-screen rounded-3xl overflow-hidden bg-black/70 backdrop-blur-xl border border-white/8 shadow-2xl relative"
      style={{ opacity: settings.windowOpacity }}
    >
      {/* Drag handle + title bar */}
      <div
        className="flex items-center justify-between px-4 py-2.5 border-b border-white/6 select-none shrink-0"
        style={{ WebkitAppRegion: 'drag' } as React.CSSProperties}
      >
        <div className="flex items-center gap-2.5">
          <div className="w-2.5 h-2.5 rounded-full bg-accent shadow-[0_0_8px_#22C55E]" />
          <span className="text-xs font-semibold text-white/70 tracking-wide">AbletonGPT</span>
        </div>

        {/* Window controls — no-drag zone */}
        <div
          className="flex items-center gap-1.5"
          style={{ WebkitAppRegion: 'no-drag' } as React.CSSProperties}
        >
          <button
            onClick={() => window.close()}
            className="w-3 h-3 rounded-full bg-white/15 hover:bg-red-500/70 transition-colors"
            aria-label="Close"
          />
        </div>
      </div>

      {/* Chat history */}
      <ChatHistory messages={messages} />

      {/* Action preview (preview mode) */}
      {pending && (
        <ActionPreviewPanel
          preview={pending}
          onConfirm={confirmPreview}
          onCancel={cancelPreview}
          autoExecuteTimeout={settings.autoExecuteTimeout}
        />
      )}

      {/* Chat input */}
      <ChatInput onSend={sendMessage} disabled={isSending} />

      {/* Status bar */}
      <StatusBar status={status} onSettingsClick={() => setShowSettings(true)} />

      {/* Settings panel (absolute overlay) */}
      {showSettings && (
        <SettingsPanel
          settings={settings}
          onSave={save}
          onClose={() => setShowSettings(false)}
        />
      )}
    </div>
  )
}
