import type { ConnectionStatus } from '../hooks/useAbleton'

interface Props {
  status: ConnectionStatus
  onSettingsClick: () => void
}

const STATUS_CONFIG: Record<ConnectionStatus, { dot: string; label: string }> = {
  connected: { dot: 'bg-accent shadow-[0_0_6px_#22C55E]', label: 'Ableton Connected' },
  connecting: { dot: 'bg-yellow-400 animate-pulse', label: 'Connecting…' },
  disconnected: { dot: 'bg-red-500', label: 'Disconnected — is Live open?' },
}

export default function StatusBar({ status, onSettingsClick }: Props) {
  const { dot, label } = STATUS_CONFIG[status]

  return (
    <div className="flex items-center justify-between px-3 py-2 border-t border-white/6">
      <div className="flex items-center gap-2">
        <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
        <span className="text-xs text-white/40">{label}</span>
      </div>
      <button
        onClick={onSettingsClick}
        className="text-white/30 hover:text-white/70 transition-colors p-1 rounded-lg hover:bg-white/5"
        aria-label="Settings"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
          <circle cx="12" cy="12" r="3"/>
          <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>
        </svg>
      </button>
    </div>
  )
}
