import { useEffect, useState } from 'react'
import type { ActionPreview } from '../types/messages'
import { describeAction } from '../types/actions'

interface Props {
  preview: ActionPreview
  onConfirm: (id: string) => void
  onCancel: (id: string) => void
  autoExecuteTimeout: number | null
}

export default function ActionPreviewPanel({ preview, onConfirm, onCancel, autoExecuteTimeout }: Props) {
  const [remaining, setRemaining] = useState<number | null>(
    autoExecuteTimeout !== null ? Math.ceil(autoExecuteTimeout / 1000) : null,
  )

  useEffect(() => {
    if (autoExecuteTimeout === null || remaining === null) return
    if (remaining <= 0) {
      onConfirm(preview.id)
      return
    }
    const t = setTimeout(() => setRemaining((r) => (r !== null ? r - 1 : null)), 1000)
    return () => clearTimeout(t)
  }, [remaining, autoExecuteTimeout, preview.id, onConfirm])

  return (
    <div className="mx-3 mb-2 rounded-2xl bg-white/5 border border-accent/30 p-3 animate-slide-up">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-medium text-accent">
          About to make {preview.actions.length} change{preview.actions.length !== 1 ? 's' : ''}
        </span>
        {remaining !== null && (
          <span className="text-xs text-white/30">Auto in {remaining}s</span>
        )}
      </div>

      <ul className="flex flex-col gap-1 mb-3 max-h-28 overflow-y-auto">
        {preview.actions.map((a, i) => (
          <li key={i} className="flex items-start gap-1.5 text-xs text-white/60 font-mono">
            <span className="text-white/30 shrink-0 mt-0.5">{i + 1}.</span>
            <span>{describeAction(a)}</span>
          </li>
        ))}
      </ul>

      <div className="flex gap-2">
        <button
          onClick={() => onConfirm(preview.id)}
          className="flex-1 h-7 rounded-xl bg-accent hover:bg-accent-dark text-black text-xs font-medium transition-colors"
        >
          Execute
        </button>
        <button
          onClick={() => onCancel(preview.id)}
          className="flex-1 h-7 rounded-xl bg-white/8 hover:bg-white/12 text-white/70 text-xs transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  )
}
